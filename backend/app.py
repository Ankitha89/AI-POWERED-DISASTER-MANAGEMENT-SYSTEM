from flask import Flask, jsonify
from flask_cors import CORS

from api.monitoring_routes import monitoring_bp
from api.severity_routes import severity_bp
from api.resource_routes import resource_bp
from api.allocation_routes import allocation_bp
from api.response_routes import response_bp
from api.disaster_data_routes import disaster_data_bp
from api.disaster_ai_routes import disaster_ai_bp

from api.legacy_api_security import (
    register_legacy_api_security
)


app = Flask(__name__)


# Configure CORS

CORS(app, resources={
    r"/api/*": {
        "origins": [
            "http://localhost:3000",
            "http://localhost:5173"
        ]
    }
})


# Register legacy API security

register_legacy_api_security(app)


# Register all Blueprints

app.register_blueprint(monitoring_bp)
app.register_blueprint(severity_bp)
app.register_blueprint(resource_bp)
app.register_blueprint(allocation_bp)
app.register_blueprint(response_bp)
app.register_blueprint(disaster_data_bp)
app.register_blueprint(disaster_ai_bp)

from api.ml_routes import ml_bp
app.register_blueprint(ml_bp)


@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "project": "AI-Powered Multi-Disaster Monitoring and Dynamic Resource Allocation System",
        "backend": "Member 4",
        "status": "Running"
    })


@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "status": "success",
        "message": "Member 4 backend is working"
    })


if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5001,
        debug=True,
        use_reloader=False
    )