// App.js
// This is the main file. It shows one of 3 "screens" depending on which
// tab button is pressed at the bottom. No navigation library needed —
// we just track which screen is active with useState, which is simpler
// to understand when you're starting out.

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ScrollView,
} from 'react-native';

import {
  loadExams,
  saveExam,
  loadSessions,
  saveSession,
} from './storage';

import {
  registerForNotifications,
  scheduleSessionEndNotification,
} from './notifications';

export default function App() {
  const [activeTab, setActiveTab] = useState('exams'); // 'exams' | 'focus' | 'progress'

  useEffect(() => {
    registerForNotifications();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {activeTab === 'exams' && <ExamsScreen />}
        {activeTab === 'focus' && <FocusScreen />}
        {activeTab === 'progress' && <ProgressScreen />}
      </View>

      {/* Bottom tab bar */}
      <View style={styles.tabBar}>
        <TabButton
          label="Exams"
          active={activeTab === 'exams'}
          onPress={() => setActiveTab('exams')}
        />
        <TabButton
          label="Focus"
          active={activeTab === 'focus'}
          onPress={() => setActiveTab('focus')}
        />
        <TabButton
          label="Progress"
          active={activeTab === 'progress'}
          onPress={() => setActiveTab('progress')}
        />
      </View>
    </SafeAreaView>
  );
}

function TabButton({ label, active, onPress }) {
  return (
    <TouchableOpacity style={styles.tabButton} onPress={onPress}>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------
// SCREEN 1: Exams — add an exam, see the list
// ---------------------------------------------------------------------
function ExamsScreen() {
  const [exams, setExams] = useState([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState(''); // format: YYYY-MM-DD
  const [topics, setTopics] = useState('');

  useEffect(() => {
    loadExams().then(setExams);
  }, []);

  const handleAddExam = async () => {
    if (!name.trim() || !date.trim()) return;

    const newExam = {
      id: Date.now().toString(),
      name: name.trim(),
      date: date.trim(),
      topics: topics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    const updated = [...exams, newExam];
    setExams(updated);
    await saveExam(updated);

    setName('');
    setDate('');
    setTopics('');
  };

  const sortedExams = [...exams].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>Your Exams</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Exam name (e.g. Data Structures)"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="Exam date (YYYY-MM-DD)"
          value={date}
          onChangeText={setDate}
        />
        <TextInput
          style={styles.input}
          placeholder="Topics, comma separated (e.g. Trees, Graphs, Sorting)"
          value={topics}
          onChangeText={setTopics}
        />
        <TouchableOpacity style={styles.button} onPress={handleAddExam}>
          <Text style={styles.buttonText}>Add Exam</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={sortedExams}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        renderItem={({ item }) => {
          const daysLeft = Math.ceil(
            (new Date(item.date) - new Date()) / (1000 * 60 * 60 * 24)
          );
          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardSubtitle}>
                {item.date} — {daysLeft >= 0 ? `${daysLeft} days left` : 'past'}
              </Text>
              {item.topics.length > 0 && (
                <Text style={styles.cardTopics}>
                  Topics: {item.topics.join(', ')}
                </Text>
              )}
            </View>
          );
        }}
      />
    </ScrollView>
  );
}

// ---------------------------------------------------------------------
// SCREEN 2: Focus — Pomodoro timer
// ---------------------------------------------------------------------
const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

function FocusScreen() {
  const [exams, setExams] = useState([]);
  const [subject, setSubject] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);

  useEffect(() => {
    loadExams().then(setExams);
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          handleSessionComplete();
          return isBreak ? FOCUS_SECONDS : BREAK_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isBreak]);

  const handleSessionComplete = async () => {
    if (!isBreak) {
      // A focus session just finished — log it
      const session = {
        id: Date.now().toString(),
        subject: subject || 'General',
        date: new Date().toISOString().split('T')[0],
        minutes: 25,
      };
      const existing = await loadSessions();
      await saveSession([...existing, session]);
    }
    setIsBreak((prev) => !prev);
  };

  const startTimer = () => {
    if (!isRunning) {
      scheduleSessionEndNotification(secondsLeft);
    }
    setIsRunning(true);
  };

  const pauseTimer = () => setIsRunning(false);

  const resetTimer = () => {
    setIsRunning(false);
    setIsBreak(false);
    setSecondsLeft(FOCUS_SECONDS);
  };

  const minutes = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (secondsLeft % 60).toString().padStart(2, '0');

  return (
    <View style={{ padding: 16, flex: 1 }}>
      <Text style={styles.heading}>
        {isBreak ? 'Break Time' : 'Focus Session'}
      </Text>

      <Text style={styles.label}>Studying for:</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
        {exams.map((exam) => (
          <TouchableOpacity
            key={exam.id}
            style={[
              styles.chip,
              subject === exam.name && styles.chipActive,
            ]}
            onPress={() => setSubject(exam.name)}
          >
            <Text
              style={[
                styles.chipText,
                subject === exam.name && styles.chipTextActive,
              ]}
            >
              {exam.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.timerText}>
        {minutes}:{seconds}
      </Text>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
        {!isRunning ? (
          <TouchableOpacity style={styles.button} onPress={startTimer}>
            <Text style={styles.buttonText}>Start</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.button} onPress={pauseTimer}>
            <Text style={styles.buttonText}>Pause</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.buttonSecondary} onPress={resetTimer}>
          <Text style={styles.buttonSecondaryText}>Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// SCREEN 3: Progress — simple heatmap of study minutes per day
// ---------------------------------------------------------------------
function ProgressScreen() {
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    loadSessions().then(setSessions);
  }, []);

  // Build a map of date -> total minutes studied
  const minutesByDate = {};
  sessions.forEach((s) => {
    minutesByDate[s.date] = (minutesByDate[s.date] || 0) + s.minutes;
  });

  // Last 28 days, oldest first
  const days = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }

  const colorForMinutes = (mins) => {
    if (!mins) return '#e5e7eb';
    if (mins < 25) return '#bbf7d0';
    if (mins < 75) return '#4ade80';
    if (mins < 150) return '#16a34a';
    return '#166534';
  };

  const totalMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>Progress</Text>
      <Text style={styles.label}>
        Total focused time: {Math.round(totalMinutes / 60)}h {totalMinutes % 60}m
      </Text>

      <View style={styles.heatmapGrid}>
        {days.map((day) => (
          <View
            key={day}
            style={[
              styles.heatmapCell,
              { backgroundColor: colorForMinutes(minutesByDate[day]) },
            ]}
          />
        ))}
      </View>
      <Text style={styles.caption}>Last 28 days — darker = more focused minutes</Text>
    </ScrollView>
  );
}

// ---------------------------------------------------------------------
// STYLES
// ---------------------------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1 },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  label: { fontSize: 14, color: '#555', marginBottom: 8 },
  caption: { fontSize: 12, color: '#888', marginTop: 8 },

  form: { marginBottom: 20 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  buttonSecondary: {
    backgroundColor: '#eee',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonSecondaryText: { color: '#333', fontWeight: '600' },

  card: {
    backgroundColor: '#f8f9fa',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  cardSubtitle: { fontSize: 13, color: '#666', marginTop: 2 },
  cardTopics: { fontSize: 13, color: '#444', marginTop: 6 },

  chip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { color: '#333' },
  chipTextActive: { color: '#fff' },

  timerText: {
    fontSize: 64,
    fontWeight: '700',
    textAlign: 'center',
    marginVertical: 40,
  },

  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  heatmapCell: {
    width: 24,
    height: 24,
    margin: 2,
    borderRadius: 4,
  },

  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tabLabel: { color: '#888', fontWeight: '600' },
  tabLabelActive: { color: '#2563eb' },
});
