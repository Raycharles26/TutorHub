
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  StatusBar,
  Alert,
  Pressable,
  ActivityIndicator,
} from 'react-native';

import type { User } from '@supabase/supabase-js';
import { supabase } from './src/supabase';
import { hasConflict } from './src/schedule';
import AuthScreen from './src/AuthScreen';
import ProfileScreen from './src/ProfileScreen';
import SessionCard from './src/SessionCard';
import { sessions } from './src/sessions';
import {
  getCurrentLocation,
  distanceM,
} from './src/location';
import { scheduleTutorReminder } from './src/notifications';
import type { TutorSession, Booking } from './src/tutoring';

const subjects = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showBookings, setShowBookings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const handleCheckIn = async (booking: Booking) => {
  try {
    const currentLocation = await getCurrentLocation();

    if (!currentLocation) {
      Alert.alert(
        'Location Required',
        'Please allow location permission to check in.'
      );
      return;
    }

    const session = sessions.find(
      (item) => item.id === booking.session_id
    );

    if (!session) {
      Alert.alert('Error', 'Session not found.');
      return;
    }

    const distance = distanceM(currentLocation, {
      latitude: session.lat,
      longitude: session.lng,
    });

    if (distance > 200) {
      Alert.alert(
        'Too Far',
        `You are ${Math.round(distance)} meters away. You must be within 200 meters to check in.`
      );
      return;
    }

    const { error } = await supabase
      .from('bookings')
      .update({ checked_in: true })
      .eq('id', booking.id)
      .eq('user_id', user!.id);

    if (error) {
      Alert.alert('Check-in Failed', error.message);
      return;
    }

    Alert.alert('Success', 'You are checked in!');
    await refreshBookings();
  } catch {
    Alert.alert('Error', 'Something went wrong during check-in.');
  }
};

  // RESTORE SUPABASE LOGIN SESSION
  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
        setAuthLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.log('Session restore error:', error.message);
      }

      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // LOAD BOOKINGS FROM SUPABASE
  useEffect(() => {
    let mounted = true;

    const loadBookings = async () => {
      if (!user) {
        setBookings([]);
        setBookingsLoading(false);
        return;
      }

      setBookingsLoading(true);

      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      if (!mounted) return;

      if (error) {
        console.log('Supabase booking error:', error.message);
        Alert.alert(
          'Loading Failed',
          'Unable to load your bookings. Please try again.'
        );
      } else {
        setBookings((data ?? []) as Booking[]);
      }

      setBookingsLoading(false);
    };

    loadBookings();

    return () => {
      mounted = false;
    };
  }, [user]);

  const refreshBookings = async () => {
    if (!user) return;

    setBookingsLoading(true);

    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Refresh error:', error.message);
      Alert.alert('Refresh Failed', 'Unable to refresh bookings.');
    } else {
      setBookings((data ?? []) as Booking[]);
    }

    setBookingsLoading(false);
  };

  const filteredSessions = sessions.filter((session) => {
    const matchesCategory =
      selectedCategory === 'All' ||
      session.category === selectedCategory;

    const searchText = search.toLowerCase();

    const matchesSearch =
      session.subject.toLowerCase().includes(searchText) ||
      session.tutor.toLowerCase().includes(searchText) ||
      session.category.toLowerCase().includes(searchText);

    return matchesCategory && matchesSearch;
  });

 

// BOOK A SESSION
const handleBookSession = (session: TutorSession) => {
  if (!user) return;

  const alreadyBooked = bookings.some(
    (booking) => booking.session_id === session.id
  );

  if (alreadyBooked) {
    Alert.alert('Already Booked', 'You already booked this session.');
    return;
  }

  // CHECK SCHEDULE CONFLICT
  const hasScheduleConflict = bookings.some((booking) => {
    const existingSession = sessions.find(
      (item) => item.id === booking.session_id
    );

    if (!existingSession) return false;

    return hasConflict(session, existingSession);
  });

  if (hasScheduleConflict) {
    Alert.alert(
      'Schedule Conflict',
      'You already have a tutoring session that overlaps with this schedule. Please choose another session.'
    );
    return;
  }

  // CHECK AVAILABLE SEATS
  const remainingSeats =
    session.seats -
    bookings.filter((item) => item.session_id === session.id).length;

  if (remainingSeats <= 0) {
    Alert.alert('Fully Booked', 'No seats available.');
    return;
  }

  Alert.alert(
    'Confirm Booking',
    `Do you want to book ${session.subject}?`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          try {
            const { error } = await supabase.from('bookings').insert({
              user_id: user.id,
              student_id: user.id,
              session_id: session.id,
              topic: session.subject,
              checked_in: false,
            });

            if (error) throw error;

            await refreshBookings();

            Alert.alert(
              'Booking Successful!',
              `${session.subject} has been saved to your bookings.`
            );

            try {
              const notificationSent =
                await scheduleTutorReminder(
                  session.subject,
                  session.day,
                  session.start_time
                );

              if (!notificationSent) {
                Alert.alert(
                  'Notification Permission',
                  'Please enable notifications to receive reminders.'
                );
              }
            } catch (notificationError) {
              console.log('Notification error:', notificationError);
            }
          } catch (error: unknown) {
            console.log('Booking error:', error);

            const message =
              error instanceof Error
                ? error.message
                : 'Unable to save your booking. Please try again.';

            Alert.alert('Booking Failed', message);
          }
        },
      },
    ]
  );
};


  // CANCEL A BOOKING
  const handleCancelBooking = (booking: Booking) => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel ${booking.topic}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('bookings')
                .delete()
                .eq('id', booking.id);

              if (error) throw error;

              Alert.alert(
                'Cancelled',
                'Your booking was successfully cancelled.'
              );

              await refreshBookings();
            } catch (error: unknown) {
              console.log('Cancel booking error:', error);

              Alert.alert(
                'Cancellation Failed',
                'Unable to cancel your booking. Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  // SESSION DETAILS
  const handleSessionPress = (session: TutorSession) => {
    Alert.alert(
      session.subject,
      `Tutor: ${session.tutor}\n\n` +
        `Category: ${session.category}\n` +
        `Schedule: ${session.day}\n` +
        `Time: ${session.start_time} - ${session.end_time}\n` +
        `Room: ${session.room}\n` +
        `Available Seats: ${
          session.seats -
          bookings.filter((item) => item.session_id === session.id).length
        }\n\n` +
        `${session.description}`,
      [
        { text: 'Close' },
        {
          text: 'Book Session',
          onPress: () => handleBookSession(session),
        },
      ]
    );
  };

  // LOGOUT
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.auth.signOut();

          if (error) {
            Alert.alert('Logout Failed', error.message);
          }
        },
      },
    ]);
  };

  if (authLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6246C7" />
        <Text style={styles.loadingText}>Loading TutorHub...</Text>
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <Text style={styles.logo}>TutorHub</Text>
            <Text style={styles.subtitle}>
              Learn together, grow together.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.bookingButton}
              onPress={() => {
                setShowBookings(!showBookings);
                setShowProfile(false);
              }}
            >
              <Text style={styles.bookingButtonText}>
                {showBookings ? 'Home' : `My Bookings (${bookings.length})`}
              </Text>
            </Pressable>

            <Pressable
              style={styles.bookingButton}
              onPress={() => {
                setShowProfile(!showProfile);
                setShowBookings(false);
              }}
            >
              <Text style={styles.bookingButtonText}>
                {showProfile ? 'Home' : 'Profile'}
              </Text>
            </Pressable>

            <Pressable style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>Logout</Text>
            </Pressable>
          </View>
        </View>

        {showProfile ? (
          <ProfileScreen />
        ) : showBookings ? (
          <>
            <Text style={styles.pageTitle}>My Bookings</Text>

            {bookingsLoading ? (
              <ActivityIndicator
                size="large"
                color="#6246C7"
                style={styles.loader}
              />
            ) : bookings.length > 0 ? (
              bookings.map((booking) => {
                const session = sessions.find(
                  (item) => item.id === booking.session_id
                );

                if (!session) return null;

                return (
                  <View key={booking.id} style={styles.bookingCard}>
                    <Text style={styles.bookingSubject}>
                      {booking.topic}
                    </Text>

                    <Text style={styles.bookingInfo}>
                      Tutor: {session.tutor}
                    </Text>

                    <Text style={styles.bookingInfo}>
                      Schedule: {session.day}
                    </Text>

                    <Text style={styles.bookingInfo}>
                      Time: {session.start_time} - {session.end_time}
                    </Text>

                    <Text style={styles.bookingInfo}>
                      Room: {session.room}
                    </Text>

                    <Text style={styles.confirmed}>Booking Confirmed</Text>
                    {booking.checked_in ? (
  <Text style={styles.confirmed}>Already Checked In ✓</Text>
) : (
  <Pressable
    style={styles.bookButton}
    onPress={() => handleCheckIn(booking)}
  >
    <Text style={styles.bookButtonText}>Check In</Text>
  </Pressable>
)}

                    <Pressable
                      style={styles.cancelButton}
                      onPress={() => handleCancelBooking(booking)}
                    >
                      <Text style={styles.cancelButtonText}>
                        Cancel Booking
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No bookings yet.</Text>
                <Text style={styles.emptySubtext}>
                  Book a tutoring session to see it here.
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <View style={styles.welcome}>
              <Text style={styles.welcomeTitle}>
                Find your perfect tutor!
              </Text>
              <Text style={styles.welcomeText}>
                Improve your skills with campus peer tutoring.
              </Text>
            </View>

            <TextInput
              style={styles.search}
              placeholder="Search subjects or tutors..."
              placeholderTextColor="#999"
              value={search}
              onChangeText={setSearch}
            />

            <Text style={styles.sectionTitle}>Categories</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {subjects.map((subject) => (
                <Pressable
                  key={subject}
                  onPress={() => setSelectedCategory(subject)}
                  style={[
                    styles.category,
                    selectedCategory === subject && styles.activeCategory,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      selectedCategory === subject &&
                        styles.activeCategoryText,
                    ]}
                  >
                    {subject}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.sectionTitle}>
              Available Sessions ({filteredSessions.length})
            </Text>

            {filteredSessions.length > 0 ? (
              filteredSessions.map((session) => (
                <View key={session.id}>
                  <SessionCard
                    session={{
                      ...session,
                      seats:
                        session.seats -
                        bookings.filter(
                          (item) => item.session_id === session.id
                        ).length,
                    }}
                    onPress={() => handleSessionPress(session)}
                  />

                  <Pressable
                    style={styles.bookButton}
                    onPress={() => handleBookSession(session)}
                  >
                    <Text style={styles.bookButtonText}>Book Session</Text>
                  </Pressable>
                </View>
              ))
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No sessions found.</Text>
                <Text style={styles.emptySubtext}>
                  Try another search or category.
                </Text>
              </View>
            )}
          </>
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7FC',
    paddingTop: 45,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F7FC',
  },
  loadingText: {
    color: '#6246C7',
    marginTop: 12,
    fontWeight: '600',
  },
  loader: {
    marginTop: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 22,
  },
  headerTitle: {
    flexShrink: 1,
  },
  headerActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  logo: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#6246C7',
  },
  subtitle: {
    color: '#777',
    marginTop: 4,
    fontSize: 12,
  },
  bookingButton: {
    backgroundColor: '#6246C7',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bookingButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  logoutButton: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  logoutButtonText: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 12,
  },
  welcome: {
    backgroundColor: '#6246C7',
    marginHorizontal: 20,
    padding: 23,
    borderRadius: 18,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  welcomeText: {
    color: '#EEE9FF',
    marginTop: 9,
    lineHeight: 21,
  },
  search: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E2F4',
    color: '#333',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#29243D',
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 15,
  },
  category: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 20,
    marginLeft: 12,
  },
  categoryText: {
    color: '#555',
    fontWeight: '600',
  },
  activeCategory: {
    backgroundColor: '#6246C7',
  },
  activeCategoryText: {
    color: '#FFFFFF',
  },
  bookButton: {
    backgroundColor: '#6246C7',
    marginHorizontal: 16,
    marginTop: -5,
    marginBottom: 20,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#29243D',
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 20,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 15,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bookingSubject: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#6246C7',
    marginBottom: 10,
  },
  bookingInfo: {
    color: '#555',
    marginTop: 6,
    fontSize: 13,
  },
  confirmed: {
    color: '#16A34A',
    fontWeight: 'bold',
    marginTop: 14,
  },
  cancelButton: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 9,
    marginTop: 15,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#DC2626',
    fontWeight: 'bold',
  },
  empty: {
    alignItems: 'center',
    padding: 30,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#6246C7',
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#777',
    textAlign: 'center',
  },
  bottomSpace: {
    height: 30,
  },
});
