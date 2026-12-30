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

export default function LoginScreen() {
  const router = useRouter();
  const {
    loginWithEmail,
    loginAsRole,
    apiMode,
    apiBaseUrl,
    modePreference,
    backendHealth,
    authNotice,
    clearAuthNotice,
    configureBackend,
    checkBackendHealth,
  } = useApp();

  const [email, setEmail] = useState('admin@laestrella.test');
  const [password, setPassword] = useState('Admin123!');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [configOpen, setConfigOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl);
  const [draftMode, setDraftMode] = useState<ApiConnectionMode>(modePreference);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const handleSubmit = async () => {
    setErrorMsg(null);
    clearAuthNotice();
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(`${err.message} (${err.code})`);
      } else {
        setErrorMsg('No se pudo iniciar sesión. Verifica tus credenciales.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (role: 'admin' | 'employee', seededEmail: string) => {
    setErrorMsg(null);
    clearAuthNotice();
    setSubmitting(true);
    try {
      await loginAsRole(role, seededEmail);
      router.replace(role === 'admin' ? '/admin' : '/employee');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(`${err.message} (${err.code})`);
      } else {
        setErrorMsg('Error al iniciar acceso rápido.');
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
                    ? `API Live · ${apiBaseUrl || 'Configurada'}`
                    : 'Modo Local Simulado'}
                </Text>
                <Badge
                  label={healthOk ? '/health OK' : 'Offline/Local'}
                  bg={healthOk ? Colors.mintSoft : Colors.coralSoft}
                  text={healthOk ? Colors.mint : Colors.coralWarm}
                  border={healthOk ? Colors.mintBorder : Colors.coralBorder}
                />
              </GlassSurface>
            </Pressable>

            {/* Brand Header with Lilac-Pink Pastel Gradient */}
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

            {/* Inline Login Error */}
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

            {/* Glassmorphism Credentials Card */}
            <GlassSurface variant="elevated" borderRadius={Radii.xl} contentStyle={styles.card}>
              <Text style={styles.cardTitle}>Iniciar sesión</Text>

              <WarmInput
                label="Correo electrónico"
                leftIcon="mail"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="admin@laestrella.test"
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
                disabled={submitting || !email.trim() || !password}
                onPress={handleSubmit}
              />
            </GlassSurface>

            {/* Quick Access Accounts */}
            <View style={styles.demoSection}>
              <View style={styles.demoHeader}>
                <View style={styles.demoLine} />
                <Text style={styles.demoLabel}>ACCESO RÁPIDO DEMO</Text>
                <View style={styles.demoLine} />
              </View>

              <View style={styles.demoGrid}>
                <Pressable
                  disabled={submitting}
                  onPress={() => handleQuickLogin('admin', 'admin@laestrella.test')}
                  style={({ pressed }) => [styles.demoCardWrap, pressed && { opacity: 0.84 }]}
                >
                  <GlassSurface
                    variant="regular"
                    borderRadius={Radii.lg}
                    contentStyle={styles.demoCard}
                  >
                    <View
                      style={[
                        styles.demoIcon,
                        { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryBorder },
                      ]}
                    >
                      <Icon name="shield" size={19} color={Colors.lilac} />
                    </View>
                    <View style={styles.demoText}>
                      <Text style={styles.demoTitle}>Admin · Eventos La Estrella</Text>
                      <Text style={styles.demoDesc}>
                        admin@laestrella.test · Tablero, catálogo y rutas
                      </Text>
                    </View>
                    <Icon name="chevronRight" size={18} color={Colors.textSecondary} />
                  </GlassSurface>
                </Pressable>

                <Pressable
                  disabled={submitting}
                  onPress={() => handleQuickLogin('employee', 'chofer@laestrella.test')}
                  style={({ pressed }) => [styles.demoCardWrap, pressed && { opacity: 0.84 }]}
                >
                  <GlassSurface
                    variant="regular"
                    borderRadius={Radii.lg}
                    contentStyle={styles.demoCard}
                  >
                    <View
                      style={[
                        styles.demoIcon,
                        { backgroundColor: Colors.mintSoft, borderColor: Colors.mintBorder },
                      ]}
                    >
                      <Icon name="truck" size={19} color={Colors.mint} />
                    </View>
                    <View style={styles.demoText}>
                      <Text style={styles.demoTitle}>Chofer · Hoja de Ruta</Text>
                      <Text style={styles.demoDesc}>
                        chofer@laestrella.test · Evidencias, recolecciones y Outbox
                      </Text>
                    </View>
                    <Icon name="chevronRight" size={18} color={Colors.textSecondary} />
                  </GlassSurface>
                </Pressable>

                <Pressable
                  disabled={submitting}
                  onPress={() => handleQuickLogin('admin', 'admin@rentaexpress.test')}
                  style={({ pressed }) => [styles.demoCardWrap, pressed && { opacity: 0.84 }]}
                >
                  <GlassSurface
                    variant="regular"
                    borderRadius={Radii.lg}
                    contentStyle={styles.demoCard}
                  >
                    <View
                      style={[
                        styles.demoIcon,
                        { backgroundColor: Colors.skySoft, borderColor: Colors.skyBorder },
                      ]}
                    >
                      <Icon name="orders" size={19} color={Colors.sky} />
                    </View>
                    <View style={styles.demoText}>
                      <Text style={styles.demoTitle}>Admin · RentaExpress (Tenant B)</Text>
                      <Text style={styles.demoDesc}>
                        admin@rentaexpress.test · Aislamiento multi-tenant RLS
                      </Text>
                    </View>
                    <Icon name="chevronRight" size={18} color={Colors.textSecondary} />
                  </GlassSurface>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Backend URL & Mode Modal */}
        <ModalSheet
          visible={configOpen}
          title="Conexión con Backend"
          subtitle="Configura Back-MesasApp o usa el simulador local completo"
          onClose={() => setConfigOpen(false)}
        >
          <View style={styles.fieldGroup}>
            <Text style={styles.modeLabel}>Modo de operación</Text>
            <View style={styles.modeRow}>
              {(
                [
                  { key: 'auto', label: 'Auto' },
                  { key: 'mock', label: 'Local Sim' },
                  { key: 'live', label: 'Live HTTP' },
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
            placeholder="https://api.tudominio.com"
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
    gap: Spacing.xl,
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
  fieldGroup: {
    gap: 6,
  },
  demoSection: {
    gap: Spacing.md,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  demoLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  demoLabel: {
    ...Typography.overline,
  },
  demoGrid: {
    gap: Spacing.sm + 2,
  },
  demoCardWrap: {
    borderRadius: Radii.lg,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md + 2,
    gap: Spacing.md,
  },
  demoIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  demoText: {
    flex: 1,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  demoDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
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
