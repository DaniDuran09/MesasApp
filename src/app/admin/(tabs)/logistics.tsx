import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { ModalSheet } from '@/components/ModalSheet';
import { Badge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { Colors, formatMXN, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import { ApiClientError, toMoneyNumber } from '@/types/api';

const VEHICLE_STATUS_META = {
  disponible: {
    label: 'Disponible',
    bg: Colors.mintSoft,
    text: Colors.mint,
    border: Colors.mintBorder,
  },
  en_ruta: {
    label: 'En ruta',
    bg: Colors.coralSoft,
    text: Colors.coralWarm,
    border: Colors.coralBorder,
  },
  mantenimiento: {
    label: 'Mantenimiento',
    bg: Colors.warningSoft,
    text: Colors.warningDark,
    border: Colors.warningBorder,
  },
} as const;

export default function AdminLogisticsScreen() {
  const router = useRouter();
  const {
    currentUser,
    apiMode,
    vehicles,
    users,
    shippingZones,
    fulfillments,
    tenantSettings,
    toggleVehicleStatus,
    createShippingZone,
    createVehicle,
    createEmployee,
    updateTenantSettings,
    logout,
  } = useApp();

  const employees = users.filter((u) => u.active && u.role === 'employee');
  const assignableDrivers = (() => {
    const activeUsers = users.filter((u) => u.active);
    const list =
      currentUser && !activeUsers.some((u) => u.id === currentUser.id)
        ? [currentUser, ...activeUsers]
        : activeUsers;
    return [...list].sort((a, b) => {
      if (a.id === currentUser?.id) return -1;
      if (b.id === currentUser?.id) return 1;
      if (a.role === 'employee' && b.role !== 'employee') return -1;
      if (a.role !== 'employee' && b.role === 'employee') return 1;
      return a.name.localeCompare(b.name);
    });
  })();
  const myAssignedRoutesCount = currentUser
    ? fulfillments.filter((f) => f.employeeId === currentUser.id).length
    : 0;

  const [vehModalOpen, setVehModalOpen] = useState(false);
  const [vehPlates, setVehPlates] = useState('');
  const [vehModel, setVehModel] = useState('');
  const [vehCapacity, setVehCapacity] = useState('');
  const [vehDriverId, setVehDriverId] = useState('');
  const [savingVeh, setSavingVeh] = useState(false);
  const [vehError, setVehError] = useState<string | null>(null);

  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [zoneName, setZoneName] = useState('');
  const [zonePostalCodes, setZonePostalCodes] = useState('44100, 44140');
  const [zoneNeighborhoods, setZoneNeighborhoods] = useState('Americana, Centro');
  const [zoneFlatFee, setZoneFlatFee] = useState('300');
  const [zoneExtraKmFee, setZoneExtraKmFee] = useState('20');
  const [zoneManeuverFee, setZoneManeuverFee] = useState('150');
  const [savingZone, setSavingZone] = useState(false);
  const [zoneError, setZoneError] = useState<string | null>(null);

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empPassword, setEmpPassword] = useState('');
  const [empRole, setEmpRole] = useState<'employee' | 'admin'>('employee');
  const [savingEmp, setSavingEmp] = useState(false);
  const [empError, setEmpError] = useState<string | null>(null);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [setDefaultShipping, setSetDefaultShipping] = useState('0');
  const [setDefaultManeuver, setSetDefaultManeuver] = useState('0');
  const [setDefaultNight, setSetDefaultNight] = useState('0');
  const [setPreReserveHours, setSetPreReserveHours] = useState('2');
  const [setOriginAddress, setSetOriginAddress] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const openSettingsModal = () => {
    setSetDefaultShipping(String(toMoneyNumber(tenantSettings?.defaultShippingFee ?? 0)));
    setSetDefaultManeuver(String(toMoneyNumber(tenantSettings?.defaultManeuverFee ?? 0)));
    setSetDefaultNight(String(toMoneyNumber(tenantSettings?.defaultNightDeliveryFee ?? 0)));
    setSetPreReserveHours(String(tenantSettings?.preReserveHours ?? 2));
    setSetOriginAddress(tenantSettings?.originAddress ?? '');
    setSettingsError(null);
    setSettingsModalOpen(true);
  };

  const handleSaveSettings = async () => {
    const ship = Number.parseFloat(setDefaultShipping);
    const man = Number.parseFloat(setDefaultManeuver);
    const night = Number.parseFloat(setDefaultNight);
    const hours = Number.parseInt(setPreReserveHours, 10);

    if (!Number.isFinite(ship) || ship < 0 || !Number.isFinite(man) || man < 0 || !Number.isFinite(night) || night < 0) {
      setSettingsError('Las tarifas deben ser números mayores o iguales a 0.');
      return;
    }
    if (!Number.isFinite(hours) || hours < 1 || hours > 72) {
      setSettingsError('La vigencia de pre-reserva debe estar entre 1 y 72 horas.');
      return;
    }

    setSavingSettings(true);
    setSettingsError(null);
    try {
      await updateTenantSettings({
        defaultShippingFee: ship,
        defaultManeuverFee: man,
        defaultNightDeliveryFee: night,
        preReserveHours: hours,
        originAddress: setOriginAddress.trim() || null,
      });
      setSettingsModalOpen(false);
    } catch (err) {
      setSettingsError(
        err instanceof ApiClientError ? err.message : 'Error al guardar tarifas del negocio.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveEmployee = async () => {
    if (!empName.trim() || !empPhone.trim() || empPassword.length < 6) {
      setEmpError('Nombre, teléfono válido y contraseña (mín. 6 caracteres) son obligatorios.');
      return;
    }
    setSavingEmp(true);
    setEmpError(null);
    try {
      await createEmployee({
        name: empName.trim(),
        phone: empPhone.trim(),
        password: empPassword,
        role: empRole,
      });
      setEmpName('');
      setEmpPhone('');
      setEmpPassword('');
      setEmpRole('employee');
      setEmpModalOpen(false);
    } catch (err) {
      setEmpError(err instanceof ApiClientError ? err.message : 'Error al registrar usuario.');
    } finally {
      setSavingEmp(false);
    }
  };

  const handleSaveVehicle = async () => {
    if (!vehPlates.trim() || !vehModel.trim()) {
      setVehError('Placas y modelo son obligatorios.');
      return;
    }
    setSavingVeh(true);
    setVehError(null);
    try {
      await createVehicle({
        plates: vehPlates.trim().toUpperCase(),
        model: vehModel.trim(),
        capacityNotes: vehCapacity.trim() || undefined,
        defaultDriverId: vehDriverId || undefined,
      });
      setVehPlates('');
      setVehModel('');
      setVehCapacity('');
      setVehDriverId('');
      setVehModalOpen(false);
    } catch (err) {
      setVehError(err instanceof ApiClientError ? err.message : 'Error al registrar vehículo.');
    } finally {
      setSavingVeh(false);
    }
  };

  const handleSaveZone = async () => {
    if (!zoneName.trim()) {
      setZoneError('El nombre de la zona es obligatorio.');
      return;
    }
    setSavingZone(true);
    setZoneError(null);
    try {
      const postalCodes = zonePostalCodes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const neighborhoods = zoneNeighborhoods
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await createShippingZone({
        name: zoneName.trim(),
        postalCodes,
        neighborhoods,
        flatFee: Number.parseFloat(zoneFlatFee) || 0,
        extraKmFee: Number.parseFloat(zoneExtraKmFee) || 0,
        maneuverFee: Number.parseFloat(zoneManeuverFee) || 0,
      });
      setZoneName('');
      setZoneModalOpen(false);
    } catch (err) {
      setZoneError(err instanceof ApiClientError ? err.message : 'Error al crear zona de flete.');
    } finally {
      setSavingZone(false);
    }
  };

  return (
    <AmbientBackground>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Contrasting Light Reference Header (#F2F2F2) */}
        <SafeAreaView edges={['top']} style={styles.lightHeader}>
          <View style={styles.lightHeaderBar}>
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ pressed }) => [styles.darkCircleBtn, pressed && { opacity: 0.78 }]}
              accessibilityRole="button"
              accessibilityLabel="Volver al tablero"
            >
              <Icon name="back" size={18} color="#FFFFFF" />
            </Pressable>

            <View style={styles.lightHeaderCenter}>
              <Text style={styles.lightHeaderTitle} numberOfLines={1}>
                Perfil de Negocio
              </Text>
              <Text style={styles.lightHeaderHandle} numberOfLines={1}>
                {currentUser?.tenantSlug ? `@${currentUser.tenantSlug}` : currentUser?.phone ?? ''}
              </Text>
            </View>

            <Pressable
              onPress={() => router.push('/employee')}
              style={({ pressed }) => [styles.darkPillBtn, pressed && { opacity: 0.82 }]}
              accessibilityRole="button"
              accessibilityLabel="Abrir mis entregas en modo chofer"
            >
              <Text style={styles.darkPillText}>
                {myAssignedRoutesCount > 0
                  ? `Mis rutas (${myAssignedRoutesCount})`
                  : 'Modo Chofer'}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>

        <View style={styles.bodyWrap}>
          {/* Overlapping Floating Dark Glass Profile Card */}
          <GlassSurface
            variant="dark"
            borderRadius={Radii.xl}
            style={styles.heroCardOverlap}
            contentStyle={styles.heroCardContent}
          >
            <View style={styles.heroProfileTop}>
              <LinearGradient
                colors={Colors.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.profileLogo}
              >
                <Icon name="store" size={24} color="#0A0A0A" />
              </LinearGradient>

              <View style={{ flex: 1 }}>
                <Text style={styles.profileName}>
                  {currentUser?.tenantName ?? 'Mi Negocio'}
                </Text>
                <Text style={styles.profileSub} numberOfLines={1}>
                  {currentUser?.name ?? 'Admin'} · {currentUser?.phone ?? ''}
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  void logout().then(() => router.replace('/login'));
                }}
                style={({ pressed }) => [styles.quickCircleBtn, pressed && { opacity: 0.78 }]}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
              >
                <Icon name="logout" size={17} color={Colors.text} />
              </Pressable>
            </View>

            {/* 3 Core Business Metrics */}
            <View style={styles.metricsRow}>
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{vehicles.length}</Text>
                <Text style={styles.metricLabel}>Vehículos</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{employees.length}</Text>
                <Text style={styles.metricLabel}>Repartidores</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{shippingZones.length}</Text>
                <Text style={styles.metricLabel}>Zonas flete</Text>
              </View>
            </View>

            {/* Profile Pills */}
            <View style={styles.pillsRow}>
              <Badge
                label={currentUser?.apiRole === 'superadmin' ? 'Superadmin' : 'Administrador'}
                bg={Colors.primarySoft}
                text={Colors.lilac}
                border={Colors.primaryBorder}
              />
              <Badge
                label={apiMode === 'live' ? 'API Live HTTP' : 'Modo Local'}
                bg={Colors.skySoft}
                text={Colors.sky}
                border={Colors.skyBorder}
              />
              <Badge
                label="Operación Activa"
                bg={Colors.mintSoft}
                text={Colors.mint}
                border={Colors.mintBorder}
              />
            </View>
          </GlassSurface>

          {/* Vehicles */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Flota y vehículos ({vehicles.length})</Text>
            <Button
              label="Nuevo"
              icon="plus"
              variant="brand"
              pill
              size="sm"
              onPress={() => {
                setVehError(null);
                setVehModalOpen(true);
              }}
            />
          </View>

          {vehicles.map((veh) => {
            const meta = VEHICLE_STATUS_META[veh.status];
            return (
              <Card key={veh.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowLeft}>
                    <View style={styles.iconFrame}>
                      <Icon name="truck" size={19} color={Colors.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{veh.model}</Text>
                      <Text style={styles.itemSub}>
                        Placas {veh.plates} · {veh.capacityLabel}
                      </Text>
                    </View>
                  </View>
                  <Badge {...meta} />
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.footerMeta}>
                    {veh.defaultDriverName
                      ? `Titular: ${veh.defaultDriverName}`
                      : 'Sin chofer titular'}
                  </Text>
                  <Button
                    label="Cambiar estado"
                    variant="secondary"
                    pill
                    size="sm"
                    onPress={() => toggleVehicleStatus(veh.id)}
                  />
                </View>
              </Card>
            );
          })}

          {/* Operational Team (Admins + Employees) */}
          <View style={[styles.sectionHeader, { marginTop: Spacing.xs }]}>
            <Text style={styles.sectionTitle}>Equipo de reparto ({assignableDrivers.length})</Text>
            <Button
              label="Nuevo"
              icon="plus"
              variant="brand"
              pill
              size="sm"
              onPress={() => {
                setEmpError(null);
                setEmpModalOpen(true);
              }}
            />
          </View>
          {assignableDrivers.map((member) => {
            const assignedCount = fulfillments.filter((f) => f.employeeId === member.id).length;
            const isMe = member.id === currentUser?.id;
            const isAdminMember = member.role === 'admin' || member.apiRole === 'superadmin';
            return (
              <Card key={member.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowLeft}>
                    <View style={styles.driverAvatarWrap}>
                      <View style={styles.iconFrame}>
                        <Text style={styles.driverInitials}>{member.avatarInitials}</Text>
                      </View>
                      <View
                        style={[
                          styles.activeDot,
                          { backgroundColor: member.active ? Colors.mintStrong : Colors.textMuted },
                        ]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>
                        {member.name}
                        {isMe ? ' (Tú)' : ''}
                      </Text>
                      <Text style={styles.itemSub}>
                        {isAdminMember ? 'Administrador · Puede repartir' : 'Repartidor'} ·{' '}
                        {member.phone}
                      </Text>
                    </View>
                  </View>
                  <Badge
                    label={`${assignedCount} ruta${assignedCount === 1 ? '' : 's'}`}
                    bg={isMe ? Colors.primarySoft : Colors.mintSoft}
                    text={isMe ? Colors.lilac : Colors.mint}
                    border={isMe ? Colors.primaryBorder : Colors.mintBorder}
                  />
                </View>
              </Card>
            );
          })}

          {/* Default Business Pricing & Operations Settings */}
          <View style={[styles.sectionHeader, { marginTop: Spacing.xs }]}>
            <Text style={styles.sectionTitle}>Tarifas por defecto del negocio</Text>
            <Button
              label="Editar"
              icon="edit"
              variant="secondary"
              pill
              size="sm"
              onPress={openSettingsModal}
            />
          </View>

          <Card>
            <Text style={styles.itemSub}>
              Se aplican automáticamente cuando no coincide una zona de flete. Usa $0 si el envío o
              recargo ya está incluido en tus precios.
            </Text>
            <View style={styles.metricsRow}>
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>
                  {toMoneyNumber(tenantSettings?.defaultShippingFee) === 0
                    ? '$0'
                    : formatMXN(toMoneyNumber(tenantSettings?.defaultShippingFee))}
                </Text>
                <Text style={styles.metricLabel}>
                  {toMoneyNumber(tenantSettings?.defaultShippingFee) === 0
                    ? 'Flete (Incluido)'
                    : 'Flete base'}
                </Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>
                  {toMoneyNumber(tenantSettings?.defaultManeuverFee) === 0
                    ? '$0'
                    : formatMXN(toMoneyNumber(tenantSettings?.defaultManeuverFee))}
                </Text>
                <Text style={styles.metricLabel}>Maniobra</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>
                  {toMoneyNumber(tenantSettings?.defaultNightDeliveryFee) === 0
                    ? '$0'
                    : formatMXN(toMoneyNumber(tenantSettings?.defaultNightDeliveryFee))}
                </Text>
                <Text style={styles.metricLabel}>Nocturno</Text>
              </View>
            </View>
            <Text style={styles.footerMeta}>
              Vigencia pre-reserva: {tenantSettings?.preReserveHours ?? 2}h
              {tenantSettings?.originAddress
                ? ` · Bodega: ${tenantSettings.originAddress}`
                : ''}
            </Text>
          </Card>

          {/* Shipping Zones */}
          <View style={[styles.sectionHeader, { marginTop: Spacing.xs }]}>
            <Text style={styles.sectionTitle}>Zonas de flete ({shippingZones.length})</Text>
            <Button
              label="Nueva zona"
              icon="plus"
              variant="secondary"
              pill
              size="sm"
              onPress={() => {
                setZoneError(null);
                setZoneModalOpen(true);
              }}
            />
          </View>

          {shippingZones.map((zone) => (
            <Card key={zone.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{zone.name}</Text>
                  <Text style={styles.itemSub}>CP: {zone.postalSummary}</Text>
                  <Text style={styles.itemSub}>Colonias: {zone.neighborhoodsSummary}</Text>
                </View>
                <Badge
                  label={formatMXN(zone.flatFee)}
                  bg={Colors.skySoft}
                  text={Colors.sky}
                  border={Colors.skyBorder}
                  large
                />
              </View>
              <Text style={styles.zoneExtra}>
                Km adicional: {formatMXN(zone.extraKmFee)}/km · Maniobra compleja:{' '}
                {formatMXN(zone.maneuverFee)}
              </Text>
            </Card>
          ))}

          {/* Field Mode Card (Own Admin Session) */}
          <Card elevated style={styles.switchCard}>
            <View style={styles.rowLeft}>
              <Icon name="truck" size={18} color={Colors.lilac} />
              <Text style={styles.itemTitle}>Mis entregas en campo (Modo Chofer)</Text>
            </View>
            <Text style={styles.itemSub}>
              Ejecuta tus entregas y recolecciones asignadas con tu propia cuenta de administrador
              (checklists, cámara, firma y cola offline SQLite).
            </Text>
            <Button
              label={
                myAssignedRoutesCount > 0
                  ? `Abrir mi hoja de ruta (${myAssignedRoutesCount})`
                  : 'Abrir mi hoja de ruta'
              }
              icon="truck"
              variant="primary"
              pill
              fullWidth
              onPress={() => router.push('/employee')}
            />
          </Card>
        </View>
      </ScrollView>

      {/* Create Vehicle Modal */}
      <ModalSheet
        visible={vehModalOpen}
        title="Nuevo vehículo"
        subtitle="Registra una unidad de reparto en el catálogo"
        onClose={() => setVehModalOpen(false)}
      >
        <WarmInput
          label="Placas"
          placeholder="Ej. JAL-8820"
          value={vehPlates}
          onChangeText={setVehPlates}
          autoCapitalize="characters"
        />
        <WarmInput
          label="Modelo"
          placeholder="Ej. Toyota Hiace Carga"
          value={vehModel}
          onChangeText={setVehModel}
        />
        <WarmInput
          label="Notas de capacidad"
          placeholder="Ej. 180 sillas o 12 mesas redondas"
          value={vehCapacity}
          onChangeText={setVehCapacity}
        />
        {assignableDrivers.length > 0 ? (
          <View style={styles.formField}>
            <Text style={styles.formLabel}>Chofer titular (opcional)</Text>
            <View style={{ gap: 6 }}>
              {assignableDrivers.map((driver) => {
                const active = vehDriverId === driver.id;
                const isMe = driver.id === currentUser?.id;
                return (
                  <Pressable
                    key={driver.id}
                    onPress={() => setVehDriverId(active ? '' : driver.id)}
                    style={[styles.driverChip, active && styles.driverChipActive]}
                  >
                    <Icon
                      name={active ? 'checkCircle' : isMe ? 'shield' : 'user'}
                      size={16}
                      color={active ? Colors.lilac : Colors.textSecondary}
                    />
                    <Text style={styles.driverChipText}>
                      {driver.name}
                      {isMe ? ' (Tú · Admin)' : driver.role === 'admin' ? ' (Admin)' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
        {vehError ? <Text style={styles.errorText}>{vehError}</Text> : null}
        <Button
          label={savingVeh ? 'Guardando...' : 'Registrar vehículo'}
          icon="check"
          variant="brand"
          pill
          fullWidth
          size="lg"
          loading={savingVeh}
          onPress={handleSaveVehicle}
        />
      </ModalSheet>

      {/* Create Employee / Team Member Modal */}
      <ModalSheet
        visible={empModalOpen}
        title="Agregar integrante"
        subtitle="Crea una cuenta vinculada a tu negocio con teléfono y contraseña"
        onClose={() => setEmpModalOpen(false)}
      >
        <WarmInput
          label="Nombre completo"
          placeholder="Ej. Luis Hernández"
          value={empName}
          onChangeText={setEmpName}
        />
        <WarmInput
          label="Teléfono (10 dígitos o +52...)"
          placeholder="Ej. 3319802211"
          keyboardType="phone-pad"
          value={empPhone}
          onChangeText={setEmpPhone}
        />
        <WarmInput
          label="Contraseña inicial (mín. 6 caracteres)"
          placeholder="••••••••"
          secureTextEntry
          value={empPassword}
          onChangeText={setEmpPassword}
        />
        <View style={styles.formField}>
          <Text style={styles.formLabel}>Rol</Text>
          <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
            {(
              [
                { key: 'employee', label: 'Repartidor' },
                { key: 'admin', label: 'Administrador' },
              ] as const
            ).map((opt) => {
              const active = empRole === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setEmpRole(opt.key)}
                  style={[styles.driverChip, { flex: 1, justifyContent: 'center' }, active && styles.driverChipActive]}
                >
                  <Text style={styles.driverChipText}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {empError ? <Text style={styles.errorText}>{empError}</Text> : null}
        <Button
          label={savingEmp ? 'Creando cuenta...' : 'Crear cuenta'}
          icon="check"
          variant="brand"
          pill
          fullWidth
          size="lg"
          loading={savingEmp}
          onPress={handleSaveEmployee}
        />
      </ModalSheet>

      {/* Business Pricing & Operations Settings Modal */}
      <ModalSheet
        visible={settingsModalOpen}
        title="Tarifas por defecto"
        subtitle="Pon $0 en cualquier cargo si ya está incluido en tus precios"
        onClose={() => setSettingsModalOpen(false)}
      >
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Flete base (MXN)"
            keyboardType="decimal-pad"
            value={setDefaultShipping}
            onChangeText={setSetDefaultShipping}
            placeholder="0"
          />
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Maniobra (MXN)"
            keyboardType="decimal-pad"
            value={setDefaultManeuver}
            onChangeText={setSetDefaultManeuver}
            placeholder="0"
          />
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Nocturno (MXN)"
            keyboardType="decimal-pad"
            value={setDefaultNight}
            onChangeText={setSetDefaultNight}
            placeholder="0"
          />
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Pre-reserva (hrs)"
            keyboardType="number-pad"
            value={setPreReserveHours}
            onChangeText={setSetPreReserveHours}
            placeholder="2"
          />
        </View>
        <WarmInput
          label="Dirección de bodega / origen (opcional)"
          placeholder="Ej. Av. López Mateos 1200, Guadalajara"
          value={setOriginAddress}
          onChangeText={setSetOriginAddress}
        />
        {settingsError ? <Text style={styles.errorText}>{settingsError}</Text> : null}
        <Button
          label={savingSettings ? 'Guardando tarifas...' : 'Guardar tarifas'}
          icon="check"
          variant="brand"
          pill
          fullWidth
          size="lg"
          loading={savingSettings}
          onPress={() => void handleSaveSettings()}
        />
      </ModalSheet>

      {/* Create Shipping Zone Modal */}
      <ModalSheet
        visible={zoneModalOpen}
        title="Nueva zona de flete"
        subtitle="Configura tarifas de envío por CP y colonia"
        onClose={() => setZoneModalOpen(false)}
      >
        <WarmInput
          label="Nombre de zona"
          placeholder="Ej. Sur / López Mateos"
          value={zoneName}
          onChangeText={setZoneName}
        />
        <WarmInput
          label="Códigos Postales (separados por coma)"
          placeholder="45600, 45608"
          value={zonePostalCodes}
          onChangeText={setZonePostalCodes}
        />
        <WarmInput
          label="Colonias (separadas por coma)"
          placeholder="Bugambilias, El Manantial"
          value={zoneNeighborhoods}
          onChangeText={setZoneNeighborhoods}
        />
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Tarifa base"
            keyboardType="decimal-pad"
            value={zoneFlatFee}
            onChangeText={setZoneFlatFee}
          />
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Km extra"
            keyboardType="decimal-pad"
            value={zoneExtraKmFee}
            onChangeText={setZoneExtraKmFee}
          />
          <WarmInput
            containerStyle={{ flex: 1 }}
            label="Maniobra"
            keyboardType="decimal-pad"
            value={zoneManeuverFee}
            onChangeText={setZoneManeuverFee}
          />
        </View>
        {zoneError ? <Text style={styles.errorText}>{zoneError}</Text> : null}
        <Button
          label={savingZone ? 'Creando zona...' : 'Guardar zona'}
          icon="check"
          variant="brand"
          pill
          fullWidth
          size="lg"
          loading={savingZone}
          onPress={handleSaveZone}
        />
      </ModalSheet>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 116,
  },
  lightHeader: {
    backgroundColor: Colors.lightHeader,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 46,
    borderBottomLeftRadius: Radii.xl,
    borderBottomRightRadius: Radii.xl,
  },
  lightHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  darkCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.darkPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightHeaderCenter: {
    flex: 1,
    alignItems: 'center',
  },
  lightHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.lightHeaderText,
  },
  lightHeaderHandle: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.lightHeaderSub,
  },
  darkPillBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.darkPill,
  },
  darkPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bodyWrap: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md + 2,
  },
  heroCardOverlap: {
    marginTop: -28,
  },
  heroCardContent: {
    padding: Spacing.lg + 2,
    gap: Spacing.md + 2,
  },
  heroProfileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  profileLogo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  profileSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  quickCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.md,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  metricVal: {
    ...Typography.numeric,
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  iconFrame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverAvatarWrap: {
    position: 'relative',
  },
  driverInitials: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  activeDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0A0A0A',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  itemSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.sm + 2,
  },
  footerMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  zoneExtra: {
    ...Typography.numeric,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  switchCard: {
    marginTop: Spacing.xs,
    borderColor: Colors.primaryBorder,
  },
  formField: {
    gap: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  driverChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm + 3,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
  },
  driverChipActive: {
    borderColor: Colors.lilac,
    backgroundColor: Colors.primarySoft,
  },
  driverChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
});
