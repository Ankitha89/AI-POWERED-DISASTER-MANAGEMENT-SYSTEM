import unittest
import math
from unittest.mock import patch

import numpy as np

from ml_engine.services.model_loader import (
    get_model,
    get_model_metadata,
    get_model_status,
    get_training_options,
    ModelUnavailableError,
    EXPECTED_FEATURES
)

from ml_engine.services.prediction_service import (
    predict_historical_injuries,
    validate_prediction_input,
    prepare_prediction_features,
    PredictionValidationError
)


class TestMLService(unittest.TestCase):

    def setUp(self):

        self.valid_input = {
            "disaster_type": "Flood",
            "country": "India",
            "affected_population": 100000,
            "month": 7
        }

    # ==========================================
    # Model loader tests
    # ==========================================

    def test_model_loading(self):

        model = get_model()

        self.assertTrue(
            hasattr(model, "predict")
        )

    def test_model_caching(self):

        self.assertIs(
            get_model(),
            get_model()
        )

    def test_model_integrity_status(self):

        status = get_model_status()

        self.assertTrue(status["available"])

        self.assertTrue(
            status["integrity_verified_at_load"]
        )

    def test_metadata_restrictions(self):

        metadata = get_model_metadata()

        self.assertTrue(
            metadata["selection_frozen"]
        )

        self.assertTrue(
            metadata["test_evaluated"]
        )

        self.assertFalse(
            metadata["operational_use_approved"]
        )

        self.assertFalse(
            metadata["automatic_resource_allocation"]
        )

    def test_training_options(self):

        options = get_training_options()

        self.assertEqual(
            options["training_records"], 1108
        )

        self.assertEqual(
            options["country_count"], 131
        )

        self.assertEqual(
            len(options["disaster_types"]), 5
        )

        self.assertIn(
            "India", options["countries"]
        )

    def test_metadata_copy_protection(self):

        metadata = get_model_metadata()

        metadata["operational_use_approved"] = True

        self.assertFalse(
            get_model_metadata()[
                "operational_use_approved"
            ]
        )

    def test_options_copy_protection(self):

        options = get_training_options()

        options["countries"].clear()

        self.assertEqual(
            len(get_training_options()["countries"]),
            131
        )

    # ==========================================
    # Feature engineering tests
    # ==========================================

    def test_feature_columns(self):

        features = prepare_prediction_features(
            self.valid_input
        )

        self.assertEqual(
            list(features.columns),
            EXPECTED_FEATURES
        )

        self.assertEqual(features.shape, (1, 5))

    def test_population_transformation(self):

        features = prepare_prediction_features(
            self.valid_input
        )

        self.assertAlmostEqual(
            features.iloc[0]["affected_population_log"],
            np.log1p(100000)
        )

    def test_month_transformation(self):

        features = prepare_prediction_features(
            self.valid_input
        )

        self.assertAlmostEqual(
            features.iloc[0]["month_sin"],
            0.0,
            places=7
        )

        self.assertAlmostEqual(
            features.iloc[0]["month_cos"],
            -1.0,
            places=7
        )

    # ==========================================
    # Prediction tests
    # ==========================================

    def test_valid_prediction(self):

        result = predict_historical_injuries(
            self.valid_input
        )

        self.assertEqual(
            result["status"], "success"
        )

        prediction = result["prediction"][
            "estimated_injuries"
        ]

        self.assertTrue(math.isfinite(prediction))

        self.assertGreaterEqual(prediction, 0)

    def test_all_disaster_types(self):

        disasters = get_training_options()[
            "disaster_types"
        ]

        for disaster in disasters:

            with self.subTest(disaster=disaster):

                payload = {
                    **self.valid_input,
                    "disaster_type": disaster
                }

                result = predict_historical_injuries(
                    payload
                )

                self.assertEqual(
                    result["status"], "success"
                )

    def test_prediction_repeatability(self):

        first = predict_historical_injuries(
            self.valid_input
        )

        second = predict_historical_injuries(
            self.valid_input
        )

        self.assertEqual(
            first["prediction"],
            second["prediction"]
        )

    def test_india_coverage(self):

        result = predict_historical_injuries(
            self.valid_input
        )

        coverage = result["data_coverage"]

        self.assertEqual(
            coverage["country_training_records"], 14
        )

        self.assertEqual(
            coverage[
                "country_disaster_training_records"
            ], 6
        )

        self.assertEqual(
            coverage["coverage_level"], "limited"
        )

    def test_outside_training_range(self):

        payload = {
            **self.valid_input,
            "affected_population": 1
        }

        result = predict_historical_injuries(
            payload
        )

        coverage = result["data_coverage"]

        self.assertFalse(
            coverage[
                "within_disaster_population_range"
            ]
        )

        self.assertEqual(
            coverage["coverage_level"],
            "very_limited"
        )

    def test_operational_restrictions(self):

        result = predict_historical_injuries(
            self.valid_input
        )

        self.assertTrue(result["experimental"])

        for field in [
            "operational_use_approved",
            "automatic_resource_allocation",
            "severity_assessment_modified",
            "database_updated"
        ]:

            self.assertFalse(result[field])

    def test_no_artificial_confidence(self):

        result = predict_historical_injuries(
            self.valid_input
        )

        self.assertIsNone(
            result["prediction"]["confidence_score"]
        )

        self.assertIsNone(
            result["prediction"]["prediction_interval"]
        )

        self.assertFalse(
            result["data_coverage"][
                "coverage_is_prediction_confidence"
            ]
        )

    # ==========================================
    # Input validation tests
    # ==========================================

    def test_invalid_disaster(self):

        self.assert_invalid(
            "disaster_type", "Unknown"
        )

    def test_invalid_country(self):

        self.assert_invalid(
            "country", "Unknown Country"
        )

    def test_negative_population(self):

        self.assert_invalid(
            "affected_population", -100
        )

    def test_zero_population(self):

        self.assert_invalid(
            "affected_population", 0
        )

    def test_decimal_population(self):

        self.assert_invalid(
            "affected_population", 10.5
        )

    def test_boolean_population(self):

        self.assert_invalid(
            "affected_population", True
        )

    def test_excessive_population(self):

        self.assert_invalid(
            "affected_population", 150000001
        )

    def test_string_population(self):

        self.assert_invalid(
            "affected_population", "100000"
        )

    def test_invalid_month(self):

        for month in [0, 13, -1, 1.5, True, "7"]:

            with self.subTest(month=month):

                self.assert_invalid(
                    "month", month
                )

    def test_missing_fields(self):

        with self.assertRaises(
            PredictionValidationError
        ):

            validate_prediction_input({
                "country": "India"
            })

    def test_unsupported_operational_field(self):

        payload = {
            **self.valid_input,
            "village_id": "test-village"
        }

        with self.assertRaises(
            PredictionValidationError
        ):

            validate_prediction_input(payload)

    def test_invalid_request_body(self):

        for payload in [None, [], "invalid", 123]:

            with self.subTest(payload=payload):

                with self.assertRaises(
                    PredictionValidationError
                ):

                    validate_prediction_input(
                        payload
                    )

    # ==========================================
    # Model failure handling
    # ==========================================

    @patch(
        "ml_engine.services.prediction_service.get_model"
    )
    def test_model_unavailable(self, mock_model):

        mock_model.side_effect = (
            ModelUnavailableError(
                "Test model unavailable"
            )
        )

        with self.assertRaises(
            ModelUnavailableError
        ):

            predict_historical_injuries(
                self.valid_input
            )

    @patch(
        "ml_engine.services.prediction_service.get_model"
    )
    def test_nonfinite_prediction(self, mock_model):

        mock_model.return_value.predict.return_value = [
            float("nan")
        ]

        with self.assertRaises(
            ModelUnavailableError
        ):

            predict_historical_injuries(
                self.valid_input
            )

    @patch(
        "ml_engine.services.prediction_service.get_model"
    )
    def test_prediction_failure(self, mock_model):

        mock_model.return_value.predict.side_effect = (
            RuntimeError("Test prediction failure")
        )

        with self.assertRaises(
            ModelUnavailableError
        ):

            predict_historical_injuries(
                self.valid_input
            )

    # ==========================================
    # Validation helper
    # ==========================================

    def assert_invalid(self, field, value):

        payload = {
            **self.valid_input,
            field: value
        }

        with self.assertRaises(
            PredictionValidationError
        ):

            validate_prediction_input(payload)


if __name__ == "__main__":

    unittest.main(verbosity=2)