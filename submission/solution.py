import pandas as pd
import numpy as np
import joblib

# Global variables
_USER_IDS = None
_MODEL_DATA = None


def preprocess(df):
    """
    Preprocess the input dataframe with enhanced features.
    Returns a pandas DataFrame ready for prediction.
    """
    global _USER_IDS, _MODEL_DATA

    # Load model data for encoders and feature columns
    if _MODEL_DATA is None:
        _MODEL_DATA = joblib.load('model.joblib')

    encoders = _MODEL_DATA['encoders']
    feature_columns = _MODEL_DATA['feature_columns']

    df = df.copy()

    # Store User_ID globally
    _USER_IDS = df['User_ID'].copy()

    # Fill missing values first
    df['Child_Dependents'] = df['Child_Dependents'].fillna(0)
    df['Infant_Dependents'] = df['Infant_Dependents'].fillna(0)

    # === ORIGINAL FEATURES ===

    # Total dependents
    df['Total_Dependents'] = df['Adult_Dependents'] + df['Child_Dependents'] + df['Infant_Dependents']

    # Has children indicator
    df['Has_Children'] = ((df['Child_Dependents'] > 0) | (df['Infant_Dependents'] > 0)).astype(int)

    # Income per dependent
    df['Income_Per_Dependent'] = df['Estimated_Annual_Income'] / (df['Total_Dependents'] + 1)

    # === NEW FEATURES FROM feature.txt ===

    # Risk Score (composite)
    df['Risk_Score'] = (
        df['Previous_Claims_Filed'] 
        - df['Years_Without_Claims'] 
        + df['Policy_Cancelled_Post_Purchase'] * 1.5
    )

    # Income per Vehicle
    df['Income_Per_Vehicle'] = df['Estimated_Annual_Income'] / (df['Vehicles_on_Policy'] + 1)

    # Claim Frequency
    df['Claim_Frequency'] = df['Previous_Claims_Filed'] / (df['Previous_Policy_Duration_Months'] + 1)

    # No Claim Ratio
    df['No_Claim_Ratio'] = df['Years_Without_Claims'] / (df['Previous_Policy_Duration_Months']/12 + 1)

    # Vehicles Per Adult
    df['Vehicles_Per_Adult'] = df['Vehicles_on_Policy'] / (df['Adult_Dependents'] + 1)

    # Amendment Rate
    df['Amendment_Rate'] = df['Policy_Amendments_Count'] / (df['Days_Since_Quote'] + 1)

    # Customer Claim Stability
    df['Customer_Claim_Stability'] = df['Years_Without_Claims'] / (df['Previous_Claims_Filed'] + 1)

    # Behavioral Volatility
    df['Behavioral_Volatility'] = (
        df['Policy_Cancelled_Post_Purchase'].fillna(0) +
        df['Previous_Claims_Filed'].fillna(0) +
        df['Policy_Amendments_Count'].fillna(0)
    )

    # Engagement Depth
    df['Engagement_Depth'] = (
        df['Policy_Amendments_Count'].fillna(0) *
        (1 - df['Policy_Cancelled_Post_Purchase'].fillna(0))
    )

    # Is Q4 (high activity period)
    month_map = {'January': 1, 'February': 2, 'March': 3, 'April': 4, 'May': 5, 'June': 6,
                 'July': 7, 'August': 8, 'September': 9, 'October': 10, 'November': 11, 'December': 12}
    df['Month_Num'] = df['Policy_Start_Month'].map(month_map)
    df['Is_Q4'] = df['Month_Num'].isin([10, 11, 12]).astype(int)

    # Encode Deductible_Tier for interactions
    deductible_map = {'Tier_1_High_Ded': 1, 'Tier_2_Mid_Ded': 2, 'Tier_3_Low_Ded': 3, 'Tier_4_Zero_Ded': 4}
    df['Deductible_Numeric'] = df['Deductible_Tier'].map(deductible_map).fillna(2)

    # Income × Deductible Interaction
    df['Income_Deductible_Interaction'] = df['Estimated_Annual_Income'] * df['Deductible_Numeric']

    # Risk × Deductible Interaction
    df['Risk_Deductible'] = df['Risk_Score'] * df['Deductible_Numeric']

    # === REMAINING ORIGINAL FEATURES ===

    # Policy stability indicator
    df['Policy_Stability'] = df['Previous_Policy_Duration_Months'] / (df['Policy_Amendments_Count'] + 1)

    # Quote to policy time ratio
    df['Quote_Processing_Ratio'] = df['Days_Since_Quote'] / (df['Underwriting_Processing_Days'] + 1)

    # Is single person
    df['Is_Single'] = (df['Total_Dependents'] == 0).astype(int)

    # Has vehicles
    df['Has_Vehicles'] = (df['Vehicles_on_Policy'] > 0).astype(int)

    # Multi-vehicle indicator
    df['Multi_Vehicle'] = (df['Vehicles_on_Policy'] > 1).astype(int)

    # Custom coverage level
    df['Custom_Coverage_Level'] = df['Custom_Riders_Requested'] + df['Grace_Period_Extensions']

    # Income bracket
    income_quantiles = [0, 20000, 35000, 50000, 75000, float('inf')]
    df['Income_Bracket'] = pd.cut(df['Estimated_Annual_Income'], bins=income_quantiles, labels=False)

    # Processing efficiency
    df['Processing_Efficiency'] = df['Underwriting_Processing_Days'] / (df['Days_Since_Quote'] + 1)

    # Is existing customer (binary)
    df['Is_Existing'] = df['Existing_Policyholder'].astype(int)

    # Cancellation prone
    df['Cancellation_Prone'] = df['Policy_Cancelled_Post_Purchase'].astype(int)

    # Policy start day of week approximation
    df['Policy_Day_Mod7'] = df['Policy_Start_Day'] % 7

    # Season from month (quarterly)
    df['Season'] = (df['Month_Num'] - 1) // 3

    # Days relative to year end
    df['Days_From_Year_End'] = (52 - df['Policy_Start_Week']).abs()

    # === HANDLE MISSING VALUES ===
    for col in df.select_dtypes(include=['float64', 'int64']).columns:
        if df[col].isnull().sum() > 0:
            df[col] = df[col].fillna(0)

    for col in df.select_dtypes(include=['object']).columns:
        if col not in ['User_ID', 'Purchased_Coverage_Bundle']:
            if df[col].isnull().sum() > 0:
                df[col] = df[col].fillna('Unknown')

    # === ENCODE CATEGORICAL VARIABLES ===
    categorical_features = ['Region_Code', 'Broker_Agency_Type', 'Deductible_Tier', 
                           'Acquisition_Channel', 'Payment_Schedule', 'Employment_Status',
                           'Policy_Start_Month']

    for col in categorical_features:
        if col in df.columns and col in encoders:
            le = encoders[col]
            df[col + '_encoded'] = df[col].astype(str).apply(
                lambda x, le=le: le.transform([x])[0] if x in le.classes_ else -1
            )

    # === DROP COLUMNS ===
    cols_to_drop = ['User_ID'] + categorical_features + ['Broker_ID', 'Employer_ID', 'Deductible_Numeric']
    if 'Purchased_Coverage_Bundle' in df.columns:
        cols_to_drop.append('Purchased_Coverage_Bundle')

    df_processed = df.drop(columns=[c for c in cols_to_drop if c in df.columns], errors='ignore')

    # Handle infinities
    df_processed = df_processed.replace([np.inf, -np.inf], np.nan)
    df_processed = df_processed.fillna(0)

    # Ensure columns match training
    for col in feature_columns:
        if col not in df_processed.columns:
            df_processed[col] = 0

    df_processed = df_processed[feature_columns]

    return df_processed


def load_model():
    """
    Load the trained model.
    Returns the model object.
    """
    global _MODEL_DATA

    if _MODEL_DATA is None:
        _MODEL_DATA = joblib.load('model.joblib')

    return _MODEL_DATA['model']


def predict(df, model):
    """
    Make predictions on preprocessed data.
    Returns a DataFrame with User_ID and Purchased_Coverage_Bundle columns.
    """
    global _USER_IDS

    predictions = model.predict(df)

    result = pd.DataFrame({
        'User_ID': _USER_IDS,
        'Purchased_Coverage_Bundle': predictions.astype(int)
    })

    return result