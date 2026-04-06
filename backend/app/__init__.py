import os
import time

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

from .extensions import db, jwt
from .routes.analytics import analytics_bp
from .routes.auth import auth_bp
from .routes.workouts import workouts_bp


def create_app():
    load_dotenv()
    app = Flask(__name__)

    db_host = os.getenv("DB_HOST", "localhost")
    db_port = os.getenv("DB_PORT", "3306")
    db_user = os.getenv("MYSQL_USER", "workout_user")
    db_password = os.getenv("MYSQL_PASSWORD", "workout_password")
    db_name = os.getenv("MYSQL_DATABASE", "workout_db")

    app.config["SQLALCHEMY_DATABASE_URI"] = (
        f"mysql+pymysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret")
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-secret")

    CORS(app, resources={r"/api/*": {"origins": "*"}})

    db.init_app(app)
    jwt.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(workouts_bp)
    app.register_blueprint(analytics_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    with app.app_context():
        last_error = None
        for _ in range(15):
            try:
                db.create_all()
                last_error = None
                break
            except Exception as err:
                last_error = err
                time.sleep(2)
        if last_error is not None:
            raise last_error

    return app
