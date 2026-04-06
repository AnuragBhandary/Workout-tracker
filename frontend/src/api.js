const usersKey = "wt_users_v1";
const sessionKey = "wt_session_v1";

function readJson(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function getWorkoutsKey(userId) {
  return `wt_workouts_v1_${userId}`;
}

function requireSession() {
  const session = readJson(sessionKey, null);
  if (!session?.userId) throw new Error("Not logged in");
  return session;
}

function computeWeeklyVolume(workouts) {
  const grouped = new Map();
  const sorted = [...workouts].sort((a, b) => (a.workout_date < b.workout_date ? -1 : 1));

  for (const w of sorted) {
    const d = new Date(`${w.workout_date}T00:00:00`);
    // ISO week (approx): shift to Thursday, then week number from Jan 1.
    const day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day + 3);
    const isoYear = d.getUTCFullYear();
    const jan4 = new Date(Date.UTC(isoYear, 0, 4));
    const jan4Day = (jan4.getUTCDay() + 6) % 7;
    jan4.setUTCDate(jan4.getUTCDate() - jan4Day + 3);
    const week = 1 + Math.round((d - jan4) / (7 * 24 * 60 * 60 * 1000));

    const key = `${isoYear}-W${String(week).padStart(2, "0")}`;
    grouped.set(key, (grouped.get(key) || 0) + Number(w.duration_minutes || 0));
  }

  const labels = [...grouped.keys()];
  const values = labels.map((l) => grouped.get(l));
  return { labels, values };
}

function computeExerciseDistribution(workouts) {
  const grouped = new Map();
  for (const w of workouts) {
    const key = (w.exercise || "Unknown").trim() || "Unknown";
    grouped.set(key, (grouped.get(key) || 0) + Number(w.duration_minutes || 0));
  }
  const labels = [...grouped.keys()];
  const values = labels.map((l) => grouped.get(l));
  return { labels, values };
}

export const api = {
  register: async (payload) => {
    const username = (payload?.username || "").trim();
    const email = (payload?.email || "").trim().toLowerCase();
    const password = payload?.password || "";

    if (!username || !email || !password) throw new Error("username, email and password are required");

    const users = readJson(usersKey, []);
    const exists = users.some((u) => u.email === email || u.username === username);
    if (exists) throw new Error("user with email or username already exists");

    const user = { id: randomId(), username, email, password };
    users.push(user);
    writeJson(usersKey, users);
    return { message: "registered successfully" };
  },

  login: async (payload) => {
    const email = (payload?.email || "").trim().toLowerCase();
    const password = payload?.password || "";
    if (!email || !password) throw new Error("email and password are required");

    const users = readJson(usersKey, []);
    const user = users.find((u) => u.email === email);
    if (!user || user.password !== password) throw new Error("invalid credentials");

    const access_token = `local_${randomId()}`;
    writeJson(sessionKey, { userId: user.id, access_token });
    return { access_token, user: { id: user.id, username: user.username, email: user.email } };
  },

  logout: async () => {
    localStorage.removeItem(sessionKey);
    return { message: "logged out" };
  },

  getWorkouts: async () => {
    const session = requireSession();
    return readJson(getWorkoutsKey(session.userId), []).sort((a, b) =>
      a.workout_date < b.workout_date ? 1 : -1
    );
  },

  createWorkout: async (_token, payload) => {
    const session = requireSession();
    const exercise = (payload?.exercise || "").trim();
    const duration = Number(payload?.duration_minutes);
    const calories = Number(payload?.calories_burned);
    const workout_date = payload?.workout_date;
    const notes = payload?.notes || "";

    if (!exercise || !Number.isFinite(duration) || !Number.isFinite(calories) || !workout_date) {
      throw new Error("exercise, duration, calories and date are required");
    }

    const workoutsKey = getWorkoutsKey(session.userId);
    const workouts = readJson(workoutsKey, []);
    const workout = {
      id: randomId(),
      exercise,
      duration_minutes: duration,
      calories_burned: calories,
      workout_date,
      notes,
      created_at: new Date().toISOString(),
    };
    workouts.push(workout);
    writeJson(workoutsKey, workouts);
    return workout;
  },

  deleteWorkout: async (_token, id) => {
    const session = requireSession();
    const workoutsKey = getWorkoutsKey(session.userId);
    const workouts = readJson(workoutsKey, []);
    writeJson(
      workoutsKey,
      workouts.filter((w) => w.id !== id)
    );
    return { message: "deleted" };
  },

  getWeeklyVolume: async () => {
    const session = requireSession();
    const workouts = readJson(getWorkoutsKey(session.userId), []);
    return computeWeeklyVolume(workouts);
  },

  getExerciseDistribution: async () => {
    const session = requireSession();
    const workouts = readJson(getWorkoutsKey(session.userId), []);
    return computeExerciseDistribution(workouts);
  },
};
