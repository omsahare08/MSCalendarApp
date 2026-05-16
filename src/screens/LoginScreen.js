import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StatusBar,
  ScrollView,
} from 'react-native';
import { signIn } from '../services/authService';
import { theme } from '../theme/theme';

const LoginScreen = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const result = await signIn();
      onLoginSuccess(result);
    } catch (error) {
      Alert.alert('Sign In Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <View style={styles.topBar} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Microsoft Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoSquares}>
            <View style={[styles.square, { backgroundColor: '#F25022' }]} />
            <View style={[styles.square, { backgroundColor: '#7FBA00' }]} />
            <View style={[styles.square, { backgroundColor: '#00A4EF' }]} />
            <View style={[styles.square, { backgroundColor: '#FFB900' }]} />
          </View>
          <Text style={styles.logoText}>Microsoft</Text>
        </View>

        {/* Headline */}
        <View style={styles.headline}>
          <Text style={styles.appName}>Calendar</Text>
          <Text style={styles.tagline}>
            Sign in to view and manage{'\n'}your calendar events
          </Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {[
            { icon: '📅', text: 'View upcoming events' },
            { icon: '✏️', text: 'Create & manage events' },
            { icon: '🔒', text: 'Secured by Microsoft Identity' },
          ].map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* Sign In Button */}
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.white} size="small" />
          ) : (
            <>
              <View style={styles.buttonLogoSmall}>
                <View style={[styles.squareSm, { backgroundColor: '#F25022' }]} />
                <View style={[styles.squareSm, { backgroundColor: '#7FBA00' }]} />
                <View style={[styles.squareSm, { backgroundColor: '#00A4EF' }]} />
                <View style={[styles.squareSm, { backgroundColor: '#FFB900' }]} />
              </View>
              <Text style={styles.buttonText}>Sign in with Microsoft</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          By signing in, you agree to Microsoft's Terms of Service and Privacy Policy.
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topBar: {
    height: 4,
    backgroundColor: theme.colors.primary,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xxl,
    paddingBottom: theme.spacing.xl,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  logoSquares: {
    width: 24,
    height: 24,
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 2,
    marginRight: theme.spacing.sm,
  },
  square: {
    width: 11,
    height: 11,
  },
  logoText: {
    fontSize: 18,
    fontWeight: '300',
    color: theme.colors.textPrimary,
    letterSpacing: 0.5,
  },
  headline: {
    marginBottom: theme.spacing.xl,
  },
  appName: {
    fontSize: 42,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    letterSpacing: -1,
    marginBottom: theme.spacing.sm,
  },
  tagline: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    lineHeight: 24,
  },
  features: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    gap: theme.spacing.md,
    ...theme.shadow.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  featureIcon: {
    fontSize: 20,
  },
  featureText: {
    fontSize: 15,
    color: theme.colors.textPrimary,
    fontWeight: '400',
  },
  button: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadow.md,
    marginBottom: theme.spacing.lg,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonLogoSmall: {
    width: 16,
    height: 16,
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 1.5,
  },
  squareSm: {
    width: 7,
    height: 7,
  },
  buttonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  disclaimer: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default LoginScreen;
