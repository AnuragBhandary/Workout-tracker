from collections import defaultdict

from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from ..models import Workout

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.get("/weekly-volume")
@jwt_required()
def weekly_volume():
    user_id = int(get_jwt_identity())
    workouts = Workout.query.filter_by(user_id=user_id).order_by(Workout.workout_date.asc()).all()

    grouped = defaultdict(int)
    for workout in workouts:
        iso_year, iso_week, _ = workout.workout_date.isocalendar()
        grouped[f"{iso_year}-W{iso_week:02d}"] += workout.duration_minutes

    labels = list(grouped.keys())
    values = [grouped[key] for key in labels]
    return jsonify({"labels": labels, "values": values})


@analytics_bp.get("/exercise-distribution")
@jwt_required()
def exercise_distribution():
    user_id = int(get_jwt_identity())
    workouts = Workout.query.filter_by(user_id=user_id).all()

    grouped = defaultdict(int)
    for workout in workouts:
        grouped[workout.exercise] += workout.duration_minutes

    labels = list(grouped.keys())
    values = [grouped[key] for key in labels]
    return jsonify({"labels": labels, "values": values})
