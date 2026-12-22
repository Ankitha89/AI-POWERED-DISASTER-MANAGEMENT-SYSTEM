
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)


# 1. Load the disaster dataset
data = pd.read_csv("severity_assessment/dataset.csv")

print("Dataset Loaded Successfully")
print("Dataset Shape:", data.shape)


# 2. Separate input features and target
X = data.drop("severity", axis=1)
y = data["severity"]


# 3. Identify categorical and numerical columns
categorical_columns = ["disaster_type"]

numerical_columns = [
    "population_affected",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity"
]


# 4. Preprocess the disaster type
preprocessor = ColumnTransformer(
    transformers=[
        (
            "disaster_type",
            OneHotEncoder(handle_unknown="ignore"),
            categorical_columns
        )
    ],
    remainder="passthrough"
)


# 5. Create the Machine Learning pipeline
model = Pipeline(
    steps=[
        ("preprocessor", preprocessor),
        (
            "classifier",
            RandomForestClassifier(
                n_estimators=100,
                random_state=42
            )
        )
    ]
)


# 6. Divide dataset into training and testing data
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.25,
    random_state=42,
    stratify=y
)


# 7. Train the model
model.fit(X_train, y_train)

print("\nModel Training Completed Successfully!")


# 8. Predict disaster severity
predictions = model.predict(X_test)


# 9. Evaluate model performance
accuracy = accuracy_score(y_test, predictions)

print("\nModel Accuracy:", round(accuracy * 100, 2), "%")

print("\nClassification Report:")
print(classification_report(y_test, predictions, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(
    y_test,
    predictions,
    labels=["Low", "Moderate", "High", "Critical"]
))


# 10. Save the trained model
joblib.dump(model, "severity_assessment/severity_model.pkl")

print("\nTrained model saved successfully!")
