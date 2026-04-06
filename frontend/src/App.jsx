import { useEffect, useMemo, useState } from "react";
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";
import { api } from "./api";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend);

const tokenKey = "workout_tracker_token";
const userKey = "workout_tracker_user";

function AuthView({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [message, setMessage] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      if (isRegister) {
        await api.register(form);
        setMessage("Registration successful. You can now login.");
        setIsRegister(false);
      } else {
        const data = await api.login({ email: form.email, password: form.password });
        onLogin(data.access_token, data.user);
      }
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <section className="card">
      <h1>Workout Tracker</h1>
      <p className="muted">Track workouts and visualize progress trends.</p>
      <form onSubmit={submit} className="grid">
        {isRegister && (
          <input
            placeholder="Username"
            value={form.username}
            onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
            required
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
          required
        />
        <button type="submit">{isRegister ? "Create account" : "Login"}</button>
      </form>
      <button className="linkButton" onClick={() => setIsRegister((prev) => !prev)}>
        {isRegister ? "Already have an account? Login" : "New user? Register"}
      </button>
      {message && <p className="message">{message}</p>}
    </section>
  );
}

function Dashboard({ token, user, onLogout }) {
  const [workouts, setWorkouts] = useState([]);
  const [weekly, setWeekly] = useState({ labels: [], values: [] });
  const [distribution, setDistribution] = useState({ labels: [], values: [] });
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    exercise: "",
    duration_minutes: "",
    calories_burned: "",
    workout_date: "",
    notes: "",
  });

  const refreshData = async () => {
    try {
      const [workoutData, weeklyData, distributionData] = await Promise.all([
        api.getWorkouts(token),
        api.getWeeklyVolume(token),
        api.getExerciseDistribution(token),
      ]);
      setWorkouts(workoutData);
      setWeekly(weeklyData);
      setDistribution(distributionData);
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    refreshData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitWorkout = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      await api.createWorkout(token, form);
      setForm({
        exercise: "",
        duration_minutes: "",
        calories_burned: "",
        workout_date: "",
        notes: "",
      });
      await refreshData();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const removeWorkout = async (id) => {
    try {
      await api.deleteWorkout(token, id);
      await refreshData();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const lineData = useMemo(
    () => ({
      labels: weekly.labels,
      datasets: [
        {
          label: "Minutes per Week",
          data: weekly.values,
          borderColor: "#2f80ed",
          backgroundColor: "rgba(47, 128, 237, 0.2)",
          tension: 0.3,
        },
      ],
    }),
    [weekly]
  );

  const doughnutData = useMemo(
    () => ({
      labels: distribution.labels,
      datasets: [
        {
          label: "Exercise Mix",
          data: distribution.values,
          backgroundColor: ["#2f80ed", "#27ae60", "#f2994a", "#9b51e0", "#eb5757", "#56ccf2"],
        },
      ],
    }),
    [distribution]
  );

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Welcome, {user.username}</h1>
          <p className="muted">Monitor workout consistency and exercise distribution.</p>
        </div>
        <button onClick={onLogout}>Logout</button>
      </header>

      <section className="card">
        <h2>Add Workout</h2>
        <form onSubmit={submitWorkout} className="grid twoCols">
          <input
            placeholder="Exercise (e.g. Running)"
            value={form.exercise}
            onChange={(e) => setForm((prev) => ({ ...prev, exercise: e.target.value }))}
            required
          />
          <input
            type="number"
            placeholder="Duration (minutes)"
            value={form.duration_minutes}
            onChange={(e) => setForm((prev) => ({ ...prev, duration_minutes: e.target.value }))}
            required
          />
          <input
            type="number"
            placeholder="Calories Burned"
            value={form.calories_burned}
            onChange={(e) => setForm((prev) => ({ ...prev, calories_burned: e.target.value }))}
            required
          />
          <input
            type="date"
            value={form.workout_date}
            onChange={(e) => setForm((prev) => ({ ...prev, workout_date: e.target.value }))}
            required
          />
          <textarea
            placeholder="Optional notes"
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
          />
          <button type="submit">Save Workout</button>
        </form>
      </section>

      <section className="dashboard">
        <article className="card">
          <h2>Weekly Volume</h2>
          {weekly.labels.length ? <Line data={lineData} /> : <p className="muted">No workout data yet.</p>}
        </article>
        <article className="card">
          <h2>Exercise Distribution</h2>
          {distribution.labels.length ? (
            <Doughnut data={doughnutData} />
          ) : (
            <p className="muted">Add workouts to see your exercise mix.</p>
          )}
        </article>
      </section>

      <section className="card">
        <h2>Workout History</h2>
        <div className="list">
          {workouts.length === 0 ? (
            <p className="muted">No workouts added yet.</p>
          ) : (
            workouts.map((workout) => (
              <article className="listItem" key={workout.id}>
                <div>
                  <h3>{workout.exercise}</h3>
                  <p>
                    {workout.duration_minutes} min - {workout.calories_burned} kcal - {workout.workout_date}
                  </p>
                  {workout.notes ? <p className="muted">{workout.notes}</p> : null}
                </div>
                <button className="danger" onClick={() => removeWorkout(workout.id)}>
                  Delete
                </button>
              </article>
            ))
          )}
        </div>
      </section>
      {message && <p className="message">{message}</p>}
    </main>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem(tokenKey) || "");
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(userKey);
    return raw ? JSON.parse(raw) : null;
  });

  const onLogin = (newToken, newUser) => {
    localStorage.setItem(tokenKey, newToken);
    localStorage.setItem(userKey, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const onLogout = () => {
    api.logout?.();
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    setToken("");
    setUser(null);
  };

  if (!token || !user) {
    return <AuthView onLogin={onLogin} />;
  }

  return <Dashboard token={token} user={user} onLogout={onLogout} />;
}
