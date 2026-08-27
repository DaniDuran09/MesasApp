import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Package, Users, CalendarCheck, TrendingUp } from 'lucide-react-native';

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const [stats, setStats] = useState({
    totalInventory: 0,
    totalCustomers: 0,
    activeRentals: 0,
    monthlyIncome: 0,
  });

  useEffect(() => {
    async function loadStats() {
      const inventoryRes = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM Inventory');
      const customersRes = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM Customers');
      const rentalsRes = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM Rentals WHERE status = "PRESTADO"');
      const incomeRes = await db.getFirstAsync<{ total: number }>('SELECT SUM(total_amount) as total FROM Rentals WHERE status = "DEVUELTO"');

      setStats({
        totalInventory: inventoryRes?.count || 0,
        totalCustomers: customersRes?.count || 0,
        activeRentals: rentalsRes?.count || 0,
        monthlyIncome: incomeRes?.total || 0,
      });
    }
    loadStats();
  }, [db]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hola,</Text>
        <Text style={styles.title}>Resumen de MesasApp</Text>
      </View>

      <View style={styles.grid}>
        <View style={styles.card}>
          <View style={[styles.iconContainer, { backgroundColor: '#e0f2fe' }]}>
            <CalendarCheck color="#0284c7" size={24} />
          </View>
          <Text style={styles.cardValue}>{stats.activeRentals}</Text>
          <Text style={styles.cardLabel}>Préstamos Activos</Text>
        </View>

        <View style={styles.card}>
          <View style={[styles.iconContainer, { backgroundColor: '#fef3c7' }]}>
            <Package color="#d97706" size={24} />
          </View>
          <Text style={styles.cardValue}>{stats.totalInventory}</Text>
          <Text style={styles.cardLabel}>Artículos en Inventario</Text>
        </View>

        <View style={styles.card}>
          <View style={[styles.iconContainer, { backgroundColor: '#e0e7ff' }]}>
            <Users color="#4f46e5" size={24} />
          </View>
          <Text style={styles.cardValue}>{stats.totalCustomers}</Text>
          <Text style={styles.cardLabel}>Clientes Registrados</Text>
        </View>

        <View style={styles.card}>
          <View style={[styles.iconContainer, { backgroundColor: '#dcfce7' }]}>
            <TrendingUp color="#16a34a" size={24} />
          </View>
          <Text style={styles.cardValue}>${stats.monthlyIncome.toFixed(2)}</Text>
          <Text style={styles.cardLabel}>Ingresos Registrados</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    width: '47%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
  },
  cardLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
});
