
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PHOTO_KEY = 'tutorhub_profile_photo';

export default function ProfileScreen() {
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPhoto = async () => {
      try {
        const savedPhoto = await AsyncStorage.getItem(PHOTO_KEY);
        if (savedPhoto) {
          setPhoto(savedPhoto);
        }
      } catch {
        Alert.alert('Error', 'Unable to load saved profile picture.');
      } finally {
        setLoading(false);
      }
    };

    loadPhoto();
  }, []);

  const savePhoto = async (uri: string) => {
    try {
      await AsyncStorage.setItem(PHOTO_KEY, uri);
      setPhoto(uri);
      Alert.alert('Success', 'Profile picture saved!');
    } catch {
      Alert.alert('Error', 'Unable to save profile picture.');
    }
  };

  const pickFromLibrary = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permission Required',
        'Please allow photo library access.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      await savePhoto(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permission =
      await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permission Required',
        'Please allow camera access.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      await savePhoto(result.assets[0].uri);
    }
  };

  const removePhoto = async () => {
    try {
      await AsyncStorage.removeItem(PHOTO_KEY);
      setPhoto(null);
      Alert.alert('Success', 'Profile picture removed.');
    } catch {
      Alert.alert('Error', 'Unable to remove picture.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Profile</Text>

      <View style={styles.profileContainer}>
        {loading ? (
          <Text>Loading profile...</Text>
        ) : photo ? (
          <Image source={{ uri: photo }} style={styles.profileImage} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>?</Text>
          </View>
        )}

        <Text style={styles.subtitle}>Profile Picture</Text>

        <Pressable style={styles.button} onPress={pickFromLibrary}>
          <Text style={styles.buttonText}>Choose from Gallery</Text>
        </Pressable>

        <Pressable style={styles.cameraButton} onPress={takePhoto}>
          <Text style={styles.buttonText}>Take a Photo</Text>
        </Pressable>

        {photo && (
          <Pressable style={styles.removeButton} onPress={removePhoto}>
            <Text style={styles.buttonText}>Remove Picture</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#142B4A',
    marginBottom: 35,
  },
  profileContainer: {
    alignItems: 'center',
  },
  profileImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    marginBottom: 15,
  },
  placeholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#DCE4EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  placeholderText: {
    fontSize: 55,
    color: '#142B4A',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 25,
    color: '#142B4A',
  },
  button: {
    backgroundColor: '#142B4A',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  cameraButton: {
    backgroundColor: '#2878C8',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  removeButton: {
    backgroundColor: '#C0392B',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
