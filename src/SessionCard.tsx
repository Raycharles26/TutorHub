
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { TutorSession } from './tutoring';

type Props = {
  session: TutorSession;
  onPress: (session: TutorSession) => void;
};

export default function SessionCard({
  session,
  onPress,
}: Props) {
  return (
    <Pressable
      style={styles.card}
      onPress={() => onPress(session)}
    >
      <View style={styles.header}>
        <View
          style={[
            styles.colorBar,
            { backgroundColor: session.color },
          ]}
        />

        <View style={styles.content}>
          <Text style={styles.category}>
            {session.category}
          </Text>

          <Text style={styles.subject}>
            {session.subject}
          </Text>

          <Text style={styles.tutor}>
            Tutor: {session.tutor}
          </Text>
        </View>
      </View>

      <Text style={styles.description}>
        {session.description}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.info}>
          {session.day} | {session.start_time}
        </Text>

        <Text style={styles.info}>
          {session.seats} seats available
        </Text>
      </View>

      <Text style={styles.room}>
        📍 {session.room}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    gap: 12,
  },
  colorBar: {
    width: 5,
    borderRadius: 5,
  },
  content: {
    flex: 1,
  },
  category: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '600',
  },
  subject: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 4,
  },
  tutor: {
    color: '#6B7280',
    marginTop: 4,
    fontSize: 13,
  },
  description: {
    color: '#4B5563',
    marginTop: 14,
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  info: {
    fontSize: 12,
    color: '#374151',
  },
  room: {
    marginTop: 10,
    color: '#6B7280',
    fontSize: 12,
  },
});
