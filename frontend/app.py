import streamlit as st
import requests
import plotly.graph_objects as go
import pandas as pd

API_URL = "http://localhost:8000"

st.set_page_config(
    page_title="Insurance Bundle Recommender",
    page_icon="🛡️",
    layout="wide",
)

st.title("Insurance Bundle Recommender")
st.markdown("Predict the best coverage bundle for a customer profile.")

# --- Sidebar: Customer Input Form ---
with st.sidebar:
    st.header("Customer Profile")

    region = st.selectbox("Region Code", ["Region_A", "Region_B", "Region_C", "Region_D"])
    broker_type = st.selectbox("Broker Agency Type", ["Broker", "Agency", "Direct"])
    deductible = st.selectbox(
        "Deductible Tier",
        ["Tier_1_High_Ded", "Tier_2_Mid_Ded", "Tier_3_Low_Ded", "Tier_4_Zero_Ded"],
    )
    acquisition = st.selectbox("Acquisition Channel", ["Online", "Agent", "Broker", "Referral"])
    payment = st.selectbox("Payment Schedule", ["Monthly", "Quarterly", "Semi-Annual", "Annual"])
    employment = st.selectbox("Employment Status", ["Employed", "Self-Employed", "Unemployed", "Retired"])
    policy_month = st.selectbox(
        "Policy Start Month",
        ["January", "February", "March", "April", "May", "June",
         "July", "August", "September", "October", "November", "December"],
    )
    policy_year = st.number_input("Policy Start Year", 2020, 2030, 2024)
    policy_week = st.number_input("Policy Start Week", 1, 52, 26)
    policy_day = st.number_input("Policy Start Day", 1, 31, 15)
    income = st.number_input("Estimated Annual Income", 0, 500000, 45000, step=5000)
    adult_deps = st.number_input("Adult Dependents", 0, 10, 1)
    child_deps = st.number_input("Child Dependents", 0, 10, 0)
    infant_deps = st.number_input("Infant Dependents", 0, 10, 0)
    existing = st.checkbox("Existing Policyholder", value=False)
    prev_claims = st.number_input("Previous Claims Filed", 0, 20, 0)
    years_no_claims = st.number_input("Years Without Claims", 0, 30, 3)
    cancelled = st.selectbox("Policy Cancelled Post Purchase", [0, 1])
    prev_duration = st.number_input("Previous Policy Duration (Months)", 0, 360, 24)
    amendments = st.number_input("Policy Amendments Count", 0, 20, 0)
    underwriting_days = st.number_input("Underwriting Processing Days", 0, 90, 7)
    vehicles = st.number_input("Vehicles on Policy", 0, 10, 1)
    riders = st.number_input("Custom Riders Requested", 0, 10, 0)
    grace_ext = st.number_input("Grace Period Extensions", 0, 10, 0)
    days_since_quote = st.number_input("Days Since Quote", 0, 365, 14)

    predict_btn = st.button("Predict Bundle", type="primary", use_container_width=True)

# --- Build payload ---
payload = {
    "Region_Code": region,
    "Broker_Agency_Type": broker_type,
    "Deductible_Tier": deductible,
    "Acquisition_Channel": acquisition,
    "Payment_Schedule": payment,
    "Employment_Status": employment,
    "Policy_Start_Month": policy_month,
    "Policy_Start_Year": policy_year,
    "Policy_Start_Week": policy_week,
    "Policy_Start_Day": policy_day,
    "Estimated_Annual_Income": income,
    "Adult_Dependents": adult_deps,
    "Child_Dependents": child_deps,
    "Infant_Dependents": infant_deps,
    "Existing_Policyholder": existing,
    "Previous_Claims_Filed": prev_claims,
    "Years_Without_Claims": years_no_claims,
    "Policy_Cancelled_Post_Purchase": cancelled,
    "Previous_Policy_Duration_Months": prev_duration,
    "Policy_Amendments_Count": amendments,
    "Underwriting_Processing_Days": underwriting_days,
    "Vehicles_on_Policy": vehicles,
    "Custom_Riders_Requested": riders,
    "Grace_Period_Extensions": grace_ext,
    "Days_Since_Quote": days_since_quote,
}

# --- Prediction ---
if predict_btn:
    with st.spinner("Predicting..."):
        try:
            # Get prediction
            resp = requests.post(f"{API_URL}/predict", json=payload, timeout=30)
            resp.raise_for_status()
            pred = resp.json()

            col1, col2 = st.columns(2)

            with col1:
                st.subheader("Prediction Result")
                st.metric("Recommended Bundle", pred["predicted_bundle_name"])
                if pred.get("confidence"):
                    st.metric("Confidence", f"{pred['confidence']:.1%}")

                if pred.get("probabilities"):
                    st.subheader("Bundle Probabilities")
                    probs = pred["probabilities"]
                    fig = go.Figure(
                        go.Bar(
                            x=list(probs.values()),
                            y=list(probs.keys()),
                            orientation="h",
                            marker_color=[
                                "#2196F3" if k != pred["predicted_bundle_name"] else "#FF9800"
                                for k in probs.keys()
                            ],
                        )
                    )
                    fig.update_layout(
                        xaxis_title="Probability",
                        yaxis_title="Bundle",
                        height=400,
                        margin=dict(l=0, r=0, t=10, b=0),
                    )
                    st.plotly_chart(fig, use_container_width=True)

            with col2:
                # Get explanation
                try:
                    exp_resp = requests.post(f"{API_URL}/explain", json=payload, timeout=60)
                    exp_resp.raise_for_status()
                    explanation = exp_resp.json()

                    st.subheader("Top Contributing Features")
                    features = explanation["top_features"]
                    feat_df = pd.DataFrame(features)

                    fig2 = go.Figure(
                        go.Bar(
                            x=[f["shap_value"] for f in features],
                            y=[f["feature"] for f in features],
                            orientation="h",
                            marker_color=[
                                "#4CAF50" if f["direction"] == "positive" else "#F44336"
                                for f in features
                            ],
                        )
                    )
                    fig2.update_layout(
                        xaxis_title="SHAP Value (impact on prediction)",
                        height=400,
                        margin=dict(l=0, r=0, t=10, b=0),
                    )
                    st.plotly_chart(fig2, use_container_width=True)

                except Exception as e:
                    st.warning(f"Could not load explanation: {e}")

        except requests.ConnectionError:
            st.error("Cannot connect to the API. Make sure the FastAPI server is running on port 8000.")
        except Exception as e:
            st.error(f"Error: {e}")
else:
    st.info("Fill in the customer profile on the left and click **Predict Bundle** to get a recommendation.")
