from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True
    assert "cache_available" in data


def test_predict_valid():
    payload = {
        "Adult_Dependents": 2,
        "Child_Dependents": 1,
        "Infant_Dependents": 0,
        "Estimated_Annual_Income": 75000,
        "Employment_Status": "Employed",
        "Region_Code": "R15",
        "Existing_Policyholder": 1,
        "Previous_Claims_Filed": 2,
        "Years_Without_Claims": 3,
        "Previous_Policy_Duration_Months": 24,
        "Policy_Cancelled_Post_Purchase": 0,
        "Deductible_Tier": "Tier_2_Mid_Ded",
        "Payment_Schedule": "Monthly",
        "Vehicles_on_Policy": 2,
        "Custom_Riders_Requested": 1,
        "Grace_Period_Extensions": 0,
        "Policy_Start_Year": 2023,
        "Policy_Start_Month": "June",
        "Policy_Start_Week": 24,
        "Policy_Start_Day": 15,
        "Days_Since_Quote": 30,
        "Underwriting_Processing_Days": 5,
        "Policy_Amendments_Count": 0,
        "Broker_ID": "BRK_0042",
        "Employer_ID": "EMP_0105",
        "Broker_Agency_Type": "Independent",
        "Acquisition_Channel": "Online",
    }
    response = client.post("/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "predicted_bundle" in data
    assert 0 <= data["predicted_bundle"] <= 9
    assert "confidence" in data
    assert "from_cache" in data


def test_predict_invalid():
    response = client.post("/predict", json={"Policy_Start_Year": "not-a-year"})
    assert response.status_code == 422


def test_model_info():
    response = client.get("/model/info")
    assert response.status_code == 200
    data = response.json()
    assert "model_type" in data
    assert "n_classes" in data
    assert data["n_classes"] == 10


def test_metrics():
    response = client.get("/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_predictions" in data
    assert "bundle_distribution" in data
    assert "average_latency_ms" in data
