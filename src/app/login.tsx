import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { Colors, Radii, Shadow, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function LoginScreen() {
  const router = useRouter();
  const { loginAsRole, loginWithEmail } = useApp();
  const [email, setEmail] = useState('admin@sillitasapp.mx');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = () => {
    const role = loginWithEmail(email);
    router.replace(role === 'admin' ? '/admin' : '/employee');
  };

  const handleQuickRole = (role: 'admin' | 'employee') => {
    loginAsRole(role);
    router.replace(role === 'admin' ? '/admin' : '/employee');
  };

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Hero */}
            <View style={styles.hero}>
              <View style={styles.logoOuter}>
                <LinearGradient
                  colors={['#3B82F6', '#2563EB', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.logoCircle}
                >
                  <View style={styles.logoSpecular} />
                  <Icon name="chair" size={34} color={Colors.textInverse} />
                </LinearGradient>
              </View>
              <Text style={styles.brand}>SillitasApp</Text>
              <Text style={styles.tagline}>
                Operación interna para renta de mobiliario, rutas y control de inventario
              </Text>
              <GlassSurface
                variant="subtle"
                borderRadius={Radii.pill}
                style={styles.demoPillWrap}
                contentStyle={styles.demoPill}
              >
                <Icon name="info" size={14} color={Colors.primaryDark} />
                <Text style={styles.demoPillText}>Modo UI Demo · Datos simulados</Text>
              </GlassSurface>
            </View>

            {/* Login Form Card */}
            <Card elevated style={styles.formCard}>
              <Text style={styles.formTitle}>Iniciar sesión</Text>
              <Text style={styles.formSubtitle}>
                Ingresa tus credenciales o usa un acceso rápido de prueba
              </Text>

              <View style={styles.field}>
                <Text style={styles.label}>Correo electrónico</Text>
                <View style={styles.inputWrap}>
                  <Icon name="mail" size={18} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="correo@sillitasapp.mx"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Contraseña</Text>
                <View style={styles.inputWrap}>
                  <Icon name="lock" size={18} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.textMuted}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Mostrar u ocultar contraseña"
                  >
                    <Icon
                      name={showPassword ? 'eyeOff' : 'eye'}
                      size={18}
                      color={Colors.textMuted}
                    />
                  </Pressable>
                </View>
              </View>

              <Button
                label="Entrar a la aplicación"
                onPress={handleSubmit}
                icon="chevronRight"
                size="lg"
                fullWidth
                style={styles.submitBtn}
              />
            </Card>

            {/* Quick Role Switchers */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>ACCESO RÁPIDO POR ROL</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.roleCards}>
              <Card onPress={() => handleQuickRole('admin')} style={styles.roleCard}>
                <View style={styles.roleRow}>
                  <LinearGradient
                    colors={['#3B82F6', '#1D4ED8']}
                    style={styles.roleIconWrap}
                  >
                    <Icon name="shield" size={24} color={Colors.textInverse} />
                  </LinearGradient>
                  <View style={styles.roleTextWrap}>
                    <Text style={styles.roleTitle}>Entrar como Administrador</Text>
                    <Text style={styles.roleDesc}>
                      Tablero, pre-reservas, modificaciones, inventario y flotilla
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={20} color={Colors.primary} />
                </View>
              </Card>

              <Card onPress={() => handleQuickRole('employee')} style={styles.roleCard}>
                <View style={styles.roleRow}>
                  <LinearGradient
                    colors={['#1E293B', '#0F172A']}
                    style={styles.roleIconWrap}
                  >
                    <Icon name="truck" size={24} color={Colors.textInverse} />
                  </LinearGradient>
                  <View style={styles.roleTextWrap}>
                    <Text style={styles.roleTitle}>Entrar como Empleado</Text>
                    <Text style={styles.roleDesc}>
                      Hoja de ruta de alto contraste, checklists, evidencias y Outbox offline
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={20} color={Colors.text} />
                </View>
              </Card>
            </View>

            <Text style={styles.footerNote}>
              En producción el token JWT se almacenará en SecureStore y el rol vendrá firmado por la API.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoOuter: {
    marginBottom: Spacing.md,
    ...Shadow.elevated,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.65)',
    overflow: 'hidden',
  },
  logoSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  brand: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.8,
  },
  tagline: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    lineHeight: 20,
    maxWidth: 320,
  },
  demoPillWrap: {
    marginTop: Spacing.md,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  demoPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  formCard: {
    marginBottom: Spacing.xs,
  },
  formTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  formSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: 50,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    paddingVertical: Spacing.sm,
  },
  submitBtn: {
    marginTop: Spacing.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginVertical: Spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.7,
  },
  roleCards: {
    gap: Spacing.md,
  },
  roleCard: {
    padding: 0,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  roleIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  roleTextWrap: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  roleDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  footerNote: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xl,
    lineHeight: 16,
  },
});
