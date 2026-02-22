from pydantic import BaseModel, Field
from typing import Optional


class CustomerProfile(BaseModel):
    """Input schema for a single customer prediction request."""

    User_ID: Optional[str] = Field(None, description="Unique customer identifier")
    Region_Code: str = Field(..., description="Customer region code")
    Broker_Agency_Type: str = Field(..., description="Broker or agency type")
    Deductible_Tier: str = Field(..., description="Deductible tier level")
    Acquisition_Channel: str = Field(..., description="How the customer was acquired")
    Payment_Schedule: str = Field(..., description="Payment frequency")
    Employment_Status: str = Field(..., description="Employment status")
    Policy_Start_Month: str = Field(..., description="Month policy starts")
    Policy_Start_Year: int = Field(..., description="Year policy starts")
    Policy_Start_Week: int = Field(..., description="Week of year policy starts")
    Policy_Start_Day: int = Field(..., description="Day of month policy starts")
    Estimated_Annual_Income: float = Field(..., description="Estimated annual income")
    Adult_Dependents: int = Field(..., description="Number of adult dependents")
    Child_Dependents: float = Field(0, description="Number of child dependents")
    Infant_Dependents: float = Field(0, description="Number of infant dependents")
    Existing_Policyholder: bool = Field(..., description="Is existing policyholder")
    Previous_Claims_Filed: int = Field(..., description="Number of previous claims")
    Years_Without_Claims: int = Field(..., description="Years without filing a claim")
    Policy_Cancelled_Post_Purchase: int = Field(
        ..., description="Whether policy was cancelled after purchase"
    )
    Previous_Policy_Duration_Months: int = Field(
        ..., description="Duration of previous policy in months"
    )
    Policy_Amendments_Count: int = Field(
        ..., description="Number of policy amendments"
    )
    Underwriting_Processing_Days: int = Field(
        ..., description="Days for underwriting processing"
    )
    Vehicles_on_Policy: int = Field(..., description="Number of vehicles on policy")
    Custom_Riders_Requested: int = Field(
        ..., description="Number of custom riders requested"
    )
    Grace_Period_Extensions: int = Field(
        ..., description="Number of grace period extensions"
    )
    Days_Since_Quote: int = Field(..., description="Days since quote was issued")


class PredictionResponse(BaseModel):
    """Output schema for a single prediction."""

    user_id: Optional[str] = None
    predicted_bundle_id: int
    predicted_bundle_name: str
    confidence: Optional[float] = None
    probabilities: Optional[dict[str, float]] = None


class BatchPredictionResponse(BaseModel):
    """Output schema for batch predictions."""

    predictions: list[PredictionResponse]
    count: int


class ExplanationResponse(BaseModel):
    """Output schema for SHAP explanation."""

    user_id: Optional[str] = None
    predicted_bundle_id: int
    predicted_bundle_name: str
    top_features: list[dict]
    shap_values: Optional[dict] = None


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    model_loaded: bool
    version: str = "1.0.0"
