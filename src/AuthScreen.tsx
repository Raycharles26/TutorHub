
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { supabase } from './supabase';

export default function AuthScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuthentication = async () => {
    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      Alert.alert(
        'Missing Information',
        'Please enter your email and password.'
      );
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    if (isRegister && password.length < 6) {
      Alert.alert(
        'Invalid Password',
        'Password must be at least 6 characters.'
      );
      return;
    }

    if (isRegister && password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Your passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        if (data.session) {
          Alert.alert(
            'Success',
            'Your TutorHub student account has been created!'
          );
        } else {
          Alert.alert(
            'Check Your Email',
            'Your account has been created. Please check your email to confirm your registration before logging in.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (error: unknown) {
      let message = 'Something went wrong. Please try again.';

      if (error instanceof Error) {
        const errorMessage = error.message.toLowerCase();

        if (errorMessage.includes('already registered')) {
          message = 'This email is already registered.';
        } else if (
          errorMessage.includes('invalid login credentials')
        ) {
          message = 'Incorrect email or password.';
        } else if (errorMessage.includes('password')) {
          message = 'Please check your password. It must be at least 6 characters.';
        } else if (errorMessage.includes('email')) {
          message = error.message;
        } else if (
          errorMessage.includes('network') ||
          errorMessage.includes('fetch')
        ) {
          message = 'Please check your internet connection.';
        } else {
          message = error.message;
        }
      }

      Alert.alert('Authentication Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.logo}>TutorHub</Text>

          <Text style={styles.subtitle}>
            Learn together, grow together.
          </Text>

          <Text style={styles.title}>
            {isRegister ? 'Create Student Account' : 'Welcome Back!'}
          </Text>

          <Text style={styles.description}>
            {isRegister
              ? 'Register to start booking tutoring sessions.'
              : 'Login to continue learning with TutorHub.'}
          </Text>

          <Text style={styles.label}>Email Address</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Password</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          {isRegister && (
            <>
              <Text style={styles.label}>Confirm Password</Text>

              <TextInput
                style={styles.input}
                placeholder="Confirm your password"
                placeholderTextColor="#999"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
              />
            </>
          )}

          <Pressable
            style={[
              styles.mainButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleAuthentication}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.mainButtonText}>
                {isRegister ? 'Create Account' : 'Login'}
              </Text>
            )}
          </Pressable>

          <Pressable
            style={styles.switchButton}
            onPress={() => {
              setIsRegister(!isRegister);
              setPassword('');
              setConfirmPassword('');
            }}
            disabled={loading}
          >
            <Text style={styles.switchText}>
              {isRegister
                ? 'Already have an account? Login'
                : "Don't have an account? Register"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7FC',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7E2F4',
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6246C7',
    textAlign: 'center',
  },
  subtitle: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 30,
  },
  title: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#29243D',
    marginBottom: 8,
  },
  description: {
    color: '#777777',
    marginBottom: 25,
    lineHeight: 20,
  },
  label: {
    fontWeight: '600',
    color: '#29243D',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#F8F7FC',
    borderWidth: 1,
    borderColor: '#E7E2F4',
    borderRadius: 10,
    padding: 15,
    color: '#333333',
  },
  mainButton: {
    backgroundColor: '#6246C7',
    padding: 16,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  mainButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  switchButton: {
    alignItems: 'center',
    marginTop: 22,
  },
  switchText: {
    color: '#6246C7',
    fontWeight: '600',
    textAlign: 'center',
  },
});
