from datetime import datetime

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from ..extensions import db
from ..models import Workout

workouts_bp = Blueprint("workouts", __name__, url_prefix="/api/workouts")


@workouts_bp.get("")
@jwt_required()
def list_workouts():
    user_id = int(get_jwt_identity())
    workouts = Workout.query.filter_by(user_id=user_id).order_by(Workout.workout_date.desc()).all()
    return jsonify([w.to_dict() for w in workouts])


@workouts_bp.post("")
@jwt_required()
def create_workout():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    exercise = (data.get("exercise") or "").strip()
    duration = data.get("duration_minutes")
    calories = data.get("calories_burned")
    workout_date = data.get("workout_date")
    notes = data.get("notes")

    if not exercise or duration is None or calories is None or not workout_date:
        return jsonify({"message": "exercise, duration, calories and date are required"}), 400

    try:
        parsed_date = datetime.strptime(workout_date, "%Y-%m-%d").date()
        duration = int(duration)
        calories = int(calories)
    except (ValueError, TypeError):
        return jsonify({"message": "invalid input types"}), 400

    workout = Workout(
        user_id=user_id,
        exercise=exercise,
        duration_minutes=duration,
        calories_burned=calories,
        workout_date=parsed_date,
        notes=notes,
    )
    db.session.add(workout)
    db.session.commit()
    return jsonify(workout.to_dict()), 201


@workouts_bp.put("/<int:workout_id>")
@jwt_required()
def update_workout(workout_id: int):
    user_id = int(get_jwt_identity())
    workout = Workout.query.filter_by(id=workout_id, user_id=user_id).first()
    if not workout:
        return jsonify({"message": "workout not found"}), 404

    data = request.get_json() or {}

    if "exercise" in data:
        workout.exercise = (data.get("exercise") or "").strip()
    if "duration_minutes" in data:
        workout.duration_minutes = int(data["duration_minutes"])
    if "calories_burned" in data:
        workout.calories_burned = int(data["calories_burned"])
    if "workout_date" in data:
        workout.workout_date = datetime.strptime(data["workout_date"], "%Y-%m-%d").date()
    if "notes" in data:
        workout.notes = data["notes"]

    db.session.commit()
    return jsonify(workout.to_dict())


@workouts_bp.delete("/<int:workout_id>")
@jwt_required()
def delete_workout(workout_id: int):
    user_id = int(get_jwt_identity())
    workout = Workout.query.filter_by(id=workout_id, user_id=user_id).first()
    if not workout:
        return jsonify({"message": "workout not found"}), 404

    db.session.delete(workout)
    db.session.commit()
    return jsonify({"message": "deleted"})
