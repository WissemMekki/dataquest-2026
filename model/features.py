import pandas as pd
import numpy as np


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Build all engineered features from raw input data.
    Mirrors the preprocessing pipeline from Phase I solution.py.
    """
    df = df.copy()

    # Fill missing values first
    df["Child_Dependents"] = df["Child_Dependents"].fillna(0)
    df["Infant_Dependents"] = df["Infant_Dependents"].fillna(0)

    # --- Base features ---
    df["Total_Dependents"] = (
        df["Adult_Dependents"] + df["Child_Dependents"] + df["Infant_Dependents"]
    )
    df["Has_Children"] = (
        (df["Child_Dependents"] > 0) | (df["Infant_Dependents"] > 0)
    ).astype(int)
    df["Income_Per_Dependent"] = df["Estimated_Annual_Income"] / (
        df["Total_Dependents"] + 1
    )

    # --- Risk features ---
    df["Risk_Score"] = (
        df["Previous_Claims_Filed"]
        - df["Years_Without_Claims"]
        + df["Policy_Cancelled_Post_Purchase"] * 1.5
    )
    df["Income_Per_Vehicle"] = df["Estimated_Annual_Income"] / (
        df["Vehicles_on_Policy"] + 1
    )
    df["Claim_Frequency"] = df["Previous_Claims_Filed"] / (
        df["Previous_Policy_Duration_Months"] + 1
    )
    df["No_Claim_Ratio"] = df["Years_Without_Claims"] / (
        df["Previous_Policy_Duration_Months"] / 12 + 1
    )
    df["Vehicles_Per_Adult"] = df["Vehicles_on_Policy"] / (
        df["Adult_Dependents"] + 1
    )
    df["Amendment_Rate"] = df["Policy_Amendments_Count"] / (
        df["Days_Since_Quote"] + 1
    )
    df["Customer_Claim_Stability"] = df["Years_Without_Claims"] / (
        df["Previous_Claims_Filed"] + 1
    )

    # --- Behavioral features ---
    df["Behavioral_Volatility"] = (
        df["Policy_Cancelled_Post_Purchase"].fillna(0)
        + df["Previous_Claims_Filed"].fillna(0)
        + df["Policy_Amendments_Count"].fillna(0)
    )
    df["Engagement_Depth"] = df["Policy_Amendments_Count"].fillna(0) * (
        1 - df["Policy_Cancelled_Post_Purchase"].fillna(0)
    )

    # --- Temporal features ---
    month_map = {
        "January": 1, "February": 2, "March": 3, "April": 4,
        "May": 5, "June": 6, "July": 7, "August": 8,
        "September": 9, "October": 10, "November": 11, "December": 12,
    }
    df["Month_Num"] = df["Policy_Start_Month"].map(month_map)
    df["Is_Q4"] = df["Month_Num"].isin([10, 11, 12]).astype(int)
    df["Policy_Day_Mod7"] = df["Policy_Start_Day"] % 7
    df["Season"] = (df["Month_Num"] - 1) // 3
    df["Days_From_Year_End"] = (52 - df["Policy_Start_Week"]).abs()

    # --- Interaction features ---
    deductible_map = {
        "Tier_1_High_Ded": 1,
        "Tier_2_Mid_Ded": 2,
        "Tier_3_Low_Ded": 3,
        "Tier_4_Zero_Ded": 4,
    }
    df["Deductible_Numeric"] = df["Deductible_Tier"].map(deductible_map).fillna(2)
    df["Income_Deductible_Interaction"] = (
        df["Estimated_Annual_Income"] * df["Deductible_Numeric"]
    )
    df["Risk_Deductible"] = df["Risk_Score"] * df["Deductible_Numeric"]

    # --- Policy features ---
    df["Policy_Stability"] = df["Previous_Policy_Duration_Months"] / (
        df["Policy_Amendments_Count"] + 1
    )
    df["Quote_Processing_Ratio"] = df["Days_Since_Quote"] / (
        df["Underwriting_Processing_Days"] + 1
    )
    df["Is_Single"] = (df["Total_Dependents"] == 0).astype(int)
    df["Has_Vehicles"] = (df["Vehicles_on_Policy"] > 0).astype(int)
    df["Multi_Vehicle"] = (df["Vehicles_on_Policy"] > 1).astype(int)
    df["Custom_Coverage_Level"] = (
        df["Custom_Riders_Requested"] + df["Grace_Period_Extensions"]
    )

    # --- Economic features ---
    income_quantiles = [0, 20000, 35000, 50000, 75000, float("inf")]
    df["Income_Bracket"] = pd.cut(
        df["Estimated_Annual_Income"], bins=income_quantiles, labels=False
    )
    df["Processing_Efficiency"] = df["Underwriting_Processing_Days"] / (
        df["Days_Since_Quote"] + 1
    )
    df["Is_Existing"] = df["Existing_Policyholder"].astype(int)
    df["Cancellation_Prone"] = df["Policy_Cancelled_Post_Purchase"].astype(int)

    return df
