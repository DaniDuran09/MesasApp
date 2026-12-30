import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { ModalSheet } from '@/components/ModalSheet';
import { Badge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { ApiConnectionMode } from '@/storage/tokenStore';
import { ApiClientError } from '@/types/api';

type AuthMode = 'login' | 'register';

export default function LoginScreen() {
  const router = useRouter();
  const {
    loginWithPhone,
    registerBusiness,
    apiMode,
    apiBaseUrl,
    modePreference,
    backendHealth,
    authNotice,
    clearAuthNotice,
    configureBackend,
    checkBackendHealth,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');

  // Login state (zero hardcoded defaults)
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Business registration state
  const [businessName, setBusinessName] = useState('');
  const [officialPhone, setOfficialPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [configOpen, setConfigOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl);
  const [draftMode, setDraftMode] = useState<ApiConnectionMode>(modePreference);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const handleLogin = async () => {
    setErrorMsg(null);
    clearAuthNotice();
    setSubmitting(true);
    try {
      await loginWithPhone(phone, password);
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(`${err.message} (${err.code})`);
      } else {
        setErrorMsg('No se pudo iniciar sesión. Verifica tu teléfono y contraseña.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (!businessName.trim() || !officialPhone.trim() || !ownerName.trim() || !regPassword) {
      setErrorMsg('Completa el nombre del negocio, teléfono oficial, tu nombre y contraseña.');
      return;
    }
    setErrorMsg(null);
    clearAuthNotice();
    setSubmitting(true);
    try {
      await registerBusiness({
        businessName: businessName.trim(),
        officialPhone: officialPhone.trim(),
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim() || undefined,
        password: regPassword,
        email: regEmail.trim() || undefined,
      });
      router.replace('/admin');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(`${err.message} (${err.code})`);
      } else {
        setErrorMsg('No se pudo crear la cuenta. Intenta nuevamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBackendConfig = async () => {
    setCheckingHealth(true);
    try {
      await configureBackend(draftUrl.trim() || null, draftMode);
      setConfigOpen(false);
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleTestHealth = async () => {
    setCheckingHealth(true);
    try {
      await configureBackend(draftUrl.trim() || null, draftMode);
      await checkBackendHealth();
    } finally {
      setCheckingHealth(false);
    }
  };

  const healthOk = backendHealth?.status === 'ok';

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Frosted Backend Status Pill */}
            <Pressable
              onPress={() => {
                setDraftUrl(apiBaseUrl);
                setDraftMode(modePreference);
                setConfigOpen(true);
              }}
              style={styles.healthPillPress}
            >
              <GlassSurface
                variant="subtle"
                borderRadius={Radii.pill}
                contentStyle={styles.healthPill}
              >
                <View
                  style={[
                    styles.healthDot,
                    { backgroundColor: healthOk ? Colors.mint : Colors.coralWarm },
                  ]}
                />
                <Text style={styles.healthText} numberOfLines={1}>
                  {apiMode === 'live'
                    ? `API Live · ${apiBaseUrl || 'Sin URL'}`
                    : 'Modo Local'}
                </Text>
                <Badge
                  label={healthOk ? '/health OK' : 'Sin conexión'}
                  bg={healthOk ? Colors.mintSoft : Colors.coralSoft}
                  text={healthOk ? Colors.mint : Colors.coralWarm}
                  border={healthOk ? Colors.mintBorder : Colors.coralBorder}
                />
              </GlassSurface>
            </Pressable>

            {/* Brand Header */}
            <View style={styles.brandBlock}>
              <LinearGradient
                colors={Colors.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoFrame}
              >
                <Icon name="chair" size={28} color="#0A0A0A" />
              </LinearGradient>
              <Text style={styles.brandTitle}>SillitasApp</Text>
              <Text style={styles.brandSubtitle}>
                Control operativo de renta, entregas y mobiliario para eventos
              </Text>
            </View>

            {/* Auth Expiration Notice */}
            {authNotice ? (
              <GlassSurface
                variant="subtle"
                borderRadius={Radii.lg}
                style={{ borderColor: Colors.coralBorder, backgroundColor: Colors.coralSoft }}
                contentStyle={styles.alertBox}
              >
                <Icon name="warning" size={17} color={Colors.coralWarm} />
                <Text style={styles.alertText}>{authNotice}</Text>
              </GlassSurface>
            ) : null}

            {/* Inline Error */}
            {errorMsg ? (
              <GlassSurface
                variant="subtle"
                borderRadius={Radii.lg}
                style={{ borderColor: Colors.dangerBorder, backgroundColor: Colors.dangerSoft }}
                contentStyle={styles.alertBox}
              >
                <Icon name="error" size={17} color={Colors.dangerDark} />
                <Text style={[styles.alertText, { color: Colors.dangerDark }]}>{errorMsg}</Text>
              </GlassSurface>
            ) : null}

            {/* Mode Switcher: Login vs Register Business */}
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setMode('login');
                }}
                style={[styles.modeChip, mode === 'login' && styles.modeChipActive]}
              >
                <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
                  Iniciar sesión
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setMode('register');
                }}
                style={[styles.modeChip, mode === 'register' && styles.modeChipActive]}
              >
                <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>
                  Registrar negocio
                </Text>
              </Pressable>
            </View>

            {mode === 'login' ? (
              <GlassSurface variant="elevated" borderRadius={Radii.xl} contentStyle={styles.card}>
                <Text style={styles.cardTitle}>Acceso con teléfono</Text>

                <WarmInput
                  label="Teléfono (10 dígitos o +52...)"
                  leftIcon="phone"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  placeholder="Ej. 3312345678"
                />

                <WarmInput
                  label="Contraseña"
                  leftIcon="lock"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholder="••••••••"
                  rightAdornment={
                    <Pressable
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel="Mostrar u ocultar contraseña"
                    >
                      <Icon
                        name={showPassword ? 'eyeOff' : 'eye'}
                        size={17}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  }
                />

                <Button
                  label={submitting ? 'Ingresando...' : 'Entrar al sistema'}
                  icon="checkCircle"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={submitting || !phone.trim() || !password}
                  onPress={handleLogin}
                />

                <Text style={styles.helperCaption}>
                  ¿Eres repartidor? Inicia sesión con el número de teléfono y contraseña que te
                  asignó tu administrador.
                </Text>
              </GlassSurface>
            ) : (
              <GlassSurface variant="elevated" borderRadius={Radii.xl} contentStyle={styles.card}>
                <Text style={styles.cardTitle}>Crear cuenta de negocio</Text>
                <Text style={styles.helperCaption}>
                  Tu número oficial vincula la empresa y su membresía (una cuenta por número).
                </Text>

                <WarmInput
                  label="Nombre del negocio"
                  leftIcon="store"
                  value={businessName}
                  onChangeText={setBusinessName}
                  placeholder="Ej. Renta de Mobiliario El Sol"
                />

                <WarmInput
                  label="Teléfono oficial del negocio (WhatsApp)"
                  leftIcon="phone"
                  value={officialPhone}
                  onChangeText={setOfficialPhone}
                  keyboardType="phone-pad"
                  placeholder="Ej. 3312345678"
                />

                <WarmInput
                  label="Tu nombre completo (Administrador)"
                  leftIcon="user"
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Ej. Daniel Durán"
                />

                <WarmInput
                  label="Tu teléfono personal (opcional si es igual al del negocio)"
                  leftIcon="phone"
                  value={ownerPhone}
                  onChangeText={setOwnerPhone}
                  keyboardType="phone-pad"
                  placeholder="Dejar vacío para usar el oficial"
                />

                <WarmInput
                  label="Correo electrónico (opcional)"
                  leftIcon="mail"
                  value={regEmail}
                  onChangeText={setRegEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="Opcional"
                />

                <WarmInput
                  label="Contraseña (mínimo 6 caracteres)"
                  leftIcon="lock"
                  value={regPassword}
                  onChangeText={setRegPassword}
                  secureTextEntry={!showPassword}
                  placeholder="••••••••"
                  rightAdornment={
                    <Pressable
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel="Mostrar u ocultar contraseña"
                    >
                      <Icon
                        name={showPassword ? 'eyeOff' : 'eye'}
                        size={17}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  }
                />

                <Button
                  label={submitting ? 'Creando cuenta...' : 'Registrar negocio y entrar'}
                  icon="checkCircle"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={
                    submitting ||
                    !businessName.trim() ||
                    !officialPhone.trim() ||
                    !ownerName.trim() ||
                    regPassword.length < 6
                  }
                  onPress={handleRegister}
                />
              </GlassSurface>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Backend URL & Mode Modal */}
        <ModalSheet
          visible={configOpen}
          title="Conexión con Backend"
          subtitle="Configura la URL del servidor Back-MesasApp"
          onClose={() => setConfigOpen(false)}
        >
          <View style={styles.fieldGroup}>
            <Text style={styles.modeLabel}>Modo de operación</Text>
            <View style={styles.modeRow}>
              {(
                [
                  { key: 'auto', label: 'Auto' },
                  { key: 'live', label: 'Live HTTP' },
                  { key: 'mock', label: 'Local Sim' },
                ] as const
              ).map((m) => {
                const active = draftMode === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setDraftMode(m.key)}
                    style={[styles.modeChip, active && styles.modeChipActive]}
                  >
                    <Text style={[styles.modeText, active && styles.modeTextActive]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <WarmInput
            label="URL Base del servidor"
            leftIcon="wifi"
            value={draftUrl}
            onChangeText={setDraftUrl}
            autoCapitalize="none"
            placeholder="http://192.168.0.195:3000"
          />

          <Button
            label={checkingHealth ? 'Verificando /health...' : 'Probar /health'}
            icon="refresh"
            variant="secondary"
            pill
            fullWidth
            loading={checkingHealth}
            onPress={handleTestHealth}
          />
          <Button
            label="Guardar configuración"
            icon="check"
            variant="brand"
            pill
            size="lg"
            fullWidth
            loading={checkingHealth}
            onPress={handleSaveBackendConfig}
          />
        </ModalSheet>
      </SafeAreaView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    gap: Spacing.lg,
  },
  healthPillPress: {
    alignSelf: 'center',
  },
  healthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
  },
  healthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  healthText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    maxWidth: 190,
  },
  brandBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logoFrame: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  brandTitle: {
    ...Typography.pageTitle,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  brandSubtitle: {
    ...Typography.caption,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 20,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.coralWarm,
    lineHeight: 18,
  },
  card: {
    padding: Spacing.xl,
    gap: Spacing.md + 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  helperCaption: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  fieldGroup: {
    gap: 6,
  },
  modeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  modeChip: {
    flex: 1,
    paddingVertical: Spacing.sm + 3,
    alignItems: 'center',
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
  },
  modeChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modeTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
});
