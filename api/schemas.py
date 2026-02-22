from pydantic import BaseModel, Field
from typing import Optional


class CustomerInput(BaseModel):
    """Input schema for a single customer prediction request."""

    User_ID: Optional[str] = Field(None, description="Unique customer identifier")
    Region_Code: str = Field("R15", description="Customer region code")
    Broker_Agency_Type: str = Field("Independent", description="Broker or agency type")
    Broker_ID: Optional[str] = Field(None, description="Broker identifier")
    Employer_ID: Optional[str] = Field(None, description="Employer identifier")
    Deductible_Tier: str = Field("Tier_2_Mid_Ded", description="Deductible tier level")
    Acquisition_Channel: str = Field("Online", description="How the customer was acquired")
    Payment_Schedule: str = Field("Monthly", description="Payment frequency")
    Employment_Status: str = Field("Employed", description="Employment status")
    Policy_Start_Month: str = Field("June", description="Month policy starts (full name)")
    Policy_Start_Year: int = Field(2024, description="Year policy starts")
    Policy_Start_Week: int = Field(26, description="Week of year policy starts")
    Policy_Start_Day: int = Field(15, description="Day of month policy starts")
    Estimated_Annual_Income: float = Field(45000, description="Estimated annual income")
    Adult_Dependents: int = Field(1, description="Number of adult dependents")
    Child_Dependents: float = Field(0, description="Number of child dependents")
    Infant_Dependents: float = Field(0, description="Number of infant dependents")
    Existing_Policyholder: int = Field(0, description="Is existing policyholder (0/1)")
    Previous_Claims_Filed: int = Field(0, description="Number of previous claims")
    Years_Without_Claims: int = Field(3, description="Years without filing a claim")
    Policy_Cancelled_Post_Purchase: int = Field(
        0, description="Whether policy was cancelled after purchase (0/1)"
    )
    Previous_Policy_Duration_Months: int = Field(
        24, description="Duration of previous policy in months"
    )
    Policy_Amendments_Count: int = Field(0, description="Number of policy amendments")
    Underwriting_Processing_Days: int = Field(
        7, description="Days for underwriting processing"
    )
    Vehicles_on_Policy: int = Field(1, description="Number of vehicles on policy")
    Custom_Riders_Requested: int = Field(
        0, description="Number of custom riders requested"
    )
    Grace_Period_Extensions: int = Field(
        0, description="Number of grace period extensions"
    )
    Days_Since_Quote: int = Field(14, description="Days since quote was issued")


class PredictionResponse(BaseModel):
    """Output schema for a single prediction."""

    predicted_bundle: int = Field(..., description="Predicted bundle class ID")
    bundle_name: str = Field(..., description="Human-readable bundle name")
    confidence: float = Field(..., description="Confidence score (max probability)")
    all_probabilities: dict[str, float] = Field(
        ..., description="Probability for each bundle class"
    )
    inference_time_ms: float = Field(..., description="Inference time in milliseconds")
    from_cache: bool = Field(
        False, description="Whether the prediction response was served from cache"
    )


class BatchPredictionItem(BaseModel):
    """Single item in a batch prediction response."""

    User_ID: Optional[str] = None
    predicted_bundle: int
    bundle_name: str
    confidence: float


class BatchPredictionResponse(BaseModel):
    """Output schema for batch predictions."""

    predictions: list[BatchPredictionItem]
    total: int
    inference_time_ms: float


class ExplanationFactor(BaseModel):
    """A single feature contribution to the prediction."""

    feature: str
    impact: float
    value: float


class ExplanationResponse(BaseModel):
    """Output schema for SHAP explanation."""

    predicted_bundle: int
    bundle_name: str
    confidence: float
    explanation: dict = Field(
        ...,
        description="Contains top_positive_factors and top_negative_factors",
    )
    inference_time_ms: float


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    model_loaded: bool
    model_type: str = "XGBoost"
    version: str = "1.0.0"
    cache_available: bool = False


class ModelInfoResponse(BaseModel):
    """Model metadata response."""

    model_type: str
    n_features: int
    n_classes: int
    model_size_mb: float
    feature_names: list[str]
    bundle_labels: dict[str, str]


class MetricsResponse(BaseModel):
    """Runtime metrics for lightweight monitoring."""

    total_predictions: int
    cache_hits: int
    cache_hit_rate: float
    bundle_distribution: dict[str, int]
    average_latency_ms: float
    uptime_seconds: float
