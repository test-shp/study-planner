// storage.js
// Small helper functions to save and load data on the phone using
// AsyncStorage — think of it like a simple local filing cabinet that
// keeps your data even after the app closes.

import AsyncStorage from '@react-native-async-storage/async-storage';

const EXAMS_KEY = 'study-planner:exams';
const SESSIONS_KEY = 'study-planner:sessions';

// ---- Exams ----

export async function loadExams() {
  try {
    const raw = await AsyncStorage.getItem(EXAMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to load exams', err);
    return [];
  }
}

export async function saveExam(examsArray) {
  try {
    await AsyncStorage.setItem(EXAMS_KEY, JSON.stringify(examsArray));
  } catch (err) {
    console.error('Failed to save exams', err);
  }
}

// ---- Pomodoro sessions ----

export async function loadSessions() {
  try {
    const raw = await AsyncStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to load sessions', err);
    return [];
  }
}

export async function saveSession(sessionsArray) {
  try {
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessionsArray));
  } catch (err) {
    console.error('Failed to save sessions', err);
  }
}
