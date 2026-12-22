import unittest

from unittest.mock import patch, MagicMock

from app import app

from ml_engine.services.model_loader import (
    ModelUnavailableError
)


class TestMLAPI(unittest.TestCase):

    def setUp(self):

        self.client = app.test_client()

        self.headers = {
            "Authorization": "Bearer test-token"
        }

        self.valid_input = {
            "disaster_type": "Flood",
            "country": "India",
            "affected_population": 100000,
            "month": 7
        }

        self.get_routes = [
            "/api/ml/status",
            "/api/ml/metadata",
            "/api/ml/performance",
            "/api/ml/options"
        ]

        # Simulate authenticated Supabase access

        self.auth_patcher = patch(
            "api.disaster_ai_routes.get_authenticated_client"
        )

        self.role_patcher = patch(
            "api.disaster_ai_routes.require_government"
        )

        self.mock_auth = self.auth_patcher.start()

        self.mock_role = self.role_patcher.start()

        self.mock_auth.return_value = MagicMock()

        self.mock_role.return_value = MagicMock()

        self.addCleanup(self.auth_patcher.stop)

        self.addCleanup(self.role_patcher.stop)

    # ==========================================
    # Authentication and authorization
    # ==========================================

    def test_unauthenticated_get_routes(self):

        for route in self.get_routes:

            with self.subTest(route=route):

                response = self.client.get(route)

                self.assertEqual(
                    response.status_code, 401
                )

        self.mock_auth.assert_not_called()

    def test_unauthenticated_prediction(self):

        response = self.client.post(
            "/api/ml/predict",
            json=self.valid_input
        )

        self.assertEqual(
            response.status_code, 401
        )

    def test_invalid_authorization_header(self):

        response = self.client.get(
            "/api/ml/status",
            headers={
                "Authorization": "Invalid token"
            }
        )

        self.assertEqual(
            response.status_code, 401
        )

    def test_invalid_session(self):

        self.mock_auth.side_effect = (
            RuntimeError("Invalid session")
        )

        response = self.client.get(
            "/api/ml/status",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 401
        )

        self.mock_role.assert_not_called()

    def test_non_government_get_routes(self):

        self.mock_role.side_effect = (
            PermissionError("Access denied")
        )

        for route in self.get_routes:

            with self.subTest(route=route):

                response = self.client.get(
                    route,
                    headers=self.headers
                )

                self.assertEqual(
                    response.status_code, 403
                )

    def test_non_government_prediction(self):

        self.mock_role.side_effect = (
            PermissionError("Access denied")
        )

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json=self.valid_input
        )

        self.assertEqual(
            response.status_code, 403
        )

    def test_authorization_service_failure(self):

        self.mock_role.side_effect = (
            RuntimeError("Authorization unavailable")
        )

        response = self.client.get(
            "/api/ml/status",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 500
        )

    # ==========================================
    # Model status API
    # ==========================================

    def test_model_status(self):

        response = self.client.get(
            "/api/ml/status",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 200
        )

        result = response.get_json()

        self.assertEqual(
            result["status"], "success"
        )

        data = result["data"]

        self.assertTrue(data["available"])

        self.assertTrue(
            data["integrity_verified_at_load"]
        )

        self.assertEqual(
            data["configuration"],
            "random_forest_log"
        )

        self.assertTrue(data["experimental"])

        self.assertFalse(
            data["operational_use_approved"]
        )

        self.assertFalse(
            data["automatic_resource_allocation"]
        )

        self.mock_auth.assert_called_once_with(
            "test-token"
        )

        self.mock_role.assert_called_once_with(
            "test-token"
        )

    # ==========================================
    # Metadata API
    # ==========================================

    def test_model_metadata(self):

        response = self.client.get(
            "/api/ml/metadata",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 200
        )

        data = response.get_json()["data"]

        self.assertEqual(
            data["algorithm"],
            "Random Forest Regressor"
        )

        self.assertEqual(
            data["training_records"], 1108
        )

        self.assertEqual(
            data["validation_records"], 251
        )

        self.assertEqual(
            data["test_records"], 303
        )

        self.assertEqual(
            len(data["features"]), 5
        )

        self.assertTrue(data["test_evaluated"])

        self.assertTrue(data["selection_frozen"])

        self.assertGreater(
            len(data["limitations"]), 0
        )

        self.assertFalse(
            data["operational_use_approved"]
        )

    # ==========================================
    # Performance API
    # ==========================================

    def test_model_performance(self):

        response = self.client.get(
            "/api/ml/performance",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 200
        )

        data = response.get_json()["data"]

        self.assertEqual(
            data["validation"]["records"], 251
        )

        self.assertEqual(
            data["test"]["records"], 303
        )

        for metric in [
            "MAE", "RMSE", "RMSLE", "R2"
        ]:

            self.assertIn(
                metric,
                data["test"]["model_metrics"]
            )

            self.assertIn(
                metric,
                data["test"]["baseline_metrics"]
            )

        self.assertAlmostEqual(
            data["test"]["model_metrics"]["R2"],
            0.015474793031038048
        )

        self.assertFalse(
            data["operational_use_approved"]
        )

    # ==========================================
    # Prediction options API
    # ==========================================

    def test_prediction_options(self):

        response = self.client.get(
            "/api/ml/options",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 200
        )

        data = response.get_json()["data"]

        self.assertEqual(
            len(data["disaster_types"]), 5
        )

        self.assertEqual(
            len(data["countries"]), 131
        )

        self.assertEqual(
            len(data["months"]), 12
        )

        self.assertIn(
            "India", data["countries"]
        )

        self.assertEqual(
            data["input_constraints"][
                "maximum_affected_population"
            ],
            150000000
        )

    # ==========================================
    # Prediction API
    # ==========================================

    def test_valid_prediction(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json=self.valid_input
        )

        self.assertEqual(
            response.status_code, 200
        )

        data = response.get_json()

        self.assertEqual(
            data["status"], "success"
        )

        self.assertGreaterEqual(
            data["prediction"]["estimated_injuries"],
            0
        )

        self.assertEqual(
            data["data_coverage"][
                "country_disaster_training_records"
            ],
            6
        )

        self.assertTrue(data["experimental"])

        self.assertFalse(
            data["operational_use_approved"]
        )

        self.assertFalse(
            data["automatic_resource_allocation"]
        )

        self.assertFalse(
            data["database_updated"]
        )

        self.assertIsNone(
            data["prediction"]["confidence_score"]
        )

    def test_all_disaster_predictions(self):

        disasters = [
            "Flood",
            "Earthquake",
            "Cyclone",
            "Fire",
            "Landslide"
        ]

        for disaster in disasters:

            with self.subTest(disaster=disaster):

                response = self.client.post(
                    "/api/ml/predict",
                    headers=self.headers,
                    json={
                        **self.valid_input,
                        "disaster_type": disaster
                    }
                )

                self.assertEqual(
                    response.status_code, 200
                )

    # ==========================================
    # Invalid request handling
    # ==========================================

    def test_invalid_population(self):

        for population in [
            -100, 0, True, 1.5, "100",
            150000001
        ]:

            with self.subTest(
                population=population
            ):

                response = self.client.post(
                    "/api/ml/predict",
                    headers=self.headers,
                    json={
                        **self.valid_input,
                        "affected_population": population
                    }
                )

                self.assertEqual(
                    response.status_code, 400
                )

    def test_invalid_month(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json={
                **self.valid_input,
                "month": 13
            }
        )

        self.assertEqual(
            response.status_code, 400
        )

    def test_unknown_country(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json={
                **self.valid_input,
                "country": "Unknown Country"
            }
        )

        self.assertEqual(
            response.status_code, 400
        )

    def test_unsupported_disaster(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json={
                **self.valid_input,
                "disaster_type": "Unknown"
            }
        )

        self.assertEqual(
            response.status_code, 400
        )

    def test_missing_fields(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json={"country": "India"}
        )

        self.assertEqual(
            response.status_code, 400
        )

    def test_operational_field_rejection(self):

        for field in [
            "village_id",
            "disaster_id",
            "allocate_resources",
            "severity"
        ]:

            with self.subTest(field=field):

                response = self.client.post(
                    "/api/ml/predict",
                    headers=self.headers,
                    json={
                        **self.valid_input,
                        field: "test"
                    }
                )

                self.assertEqual(
                    response.status_code, 400
                )

    def test_invalid_json(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            data="{invalid-json",
            content_type="application/json"
        )

        self.assertEqual(
            response.status_code, 400
        )

    def test_non_object_json(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json=[]
        )

        self.assertEqual(
            response.status_code, 400
        )

    def test_unsupported_content_type(self):

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            data="sample text",
            content_type="text/plain"
        )

        self.assertEqual(
            response.status_code, 415
        )

    def test_unsupported_http_method(self):

        response = self.client.get(
            "/api/ml/predict",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 405
        )

    # ==========================================
    # Model failure handling
    # ==========================================

    @patch("api.ml_routes.get_model_status")
    def test_model_unavailable(self, mock_status):

        mock_status.side_effect = (
            ModelUnavailableError(
                "Test model unavailable"
            )
        )

        response = self.client.get(
            "/api/ml/status",
            headers=self.headers
        )

        self.assertEqual(
            response.status_code, 503
        )

        self.assertEqual(
            response.get_json()["status"],
            "error"
        )

    @patch(
        "api.ml_routes.predict_historical_injuries"
    )
    def test_prediction_model_unavailable(
        self, mock_predict
    ):

        mock_predict.side_effect = (
            ModelUnavailableError(
                "Test prediction unavailable"
            )
        )

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json=self.valid_input
        )

        self.assertEqual(
            response.status_code, 503
        )

    @patch(
        "api.ml_routes.predict_historical_injuries"
    )
    def test_unexpected_service_failure(
        self, mock_predict
    ):

        mock_predict.side_effect = (
            RuntimeError("Internal test error")
        )

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json=self.valid_input
        )

        self.assertEqual(
            response.status_code, 500
        )

        self.assertNotIn(
            "Internal test error",
            response.get_data(as_text=True)
        )

    # ==========================================
    # Response security
    # ==========================================

    def test_response_cache_protection(self):

        for route in self.get_routes:

            with self.subTest(route=route):

                response = self.client.get(
                    route,
                    headers=self.headers
                )

                self.assertEqual(
                    response.headers.get(
                        "Cache-Control"
                    ),
                    "no-store"
                )

        response = self.client.post(
            "/api/ml/predict",
            headers=self.headers,
            json=self.valid_input
        )

        self.assertEqual(
            response.headers.get("Cache-Control"),
            "no-store"
        )

    def test_unauthorized_cache_protection(self):

        response = self.client.get(
            "/api/ml/status"
        )

        self.assertEqual(
            response.status_code, 401
        )

        self.assertEqual(
            response.headers.get("Cache-Control"),
            "no-store"
        )


if __name__ == "__main__":

    unittest.main(verbosity=2)