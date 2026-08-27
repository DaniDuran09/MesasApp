import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { CalendarCheck, Plus, User, CalendarDays } from 'lucide-react-native';

interface Rental {
  id: number;
  customer_name: string;
  status: string;
  rental_date: string;
  total_amount: number;
}

export default function RentalsScreen() {
  const db = useSQLiteContext();
  const [rentals, setRentals] = useState<Rental[]>([]);

  useEffect(() => {
    async function loadData() {
      // Mock data just for structure until we build the create rental flow
      const query = `
        SELECT r.id, c.name as customer_name, r.status, r.rental_date, r.total_amount 
        FROM Rentals r
        LEFT JOIN Customers c ON r.customer_id = c.id
        ORDER BY r.id DESC
      `;
      const allRentals = await db.getAllAsync<Rental>(query);
      setRentals(allRentals);
    }
    loadData();
  }, [db]);

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'COTIZACION': return '#f59e0b'; // amber
      case 'PRESTADO': return '#0ea5e9'; // sky
      case 'DEVUELTO': return '#10b981'; // emerald
      default: return '#64748b';
    }
  };

  const renderItem = ({ item }: { item: Rental }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <Text style={styles.rentalId}>#{item.id}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.totalText}>${item.total_amount?.toFixed(2) || '0.00'}</Text>
      </View>
      
      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <User color="#64748b" size={16} />
          <Text style={styles.infoText}>{item.customer_name || 'Sin cliente asignado'}</Text>
        </View>
        <View style={styles.infoRow}>
          <CalendarDays color="#64748b" size={16} />
          <Text style={styles.infoText}>{item.rental_date || 'Fecha por definir'}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {rentals.length === 0 ? (
        <View style={styles.emptyState}>
          <CalendarCheck color="#cbd5e1" size={64} />
          <Text style={styles.emptyStateTitle}>No hay rentas registradas</Text>
          <Text style={styles.emptyStateDesc}>Presiona el botón + para crear una nueva cotización o renta.</Text>
        </View>
      ) : (
        <FlatList
          data={rentals}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}
      <TouchableOpacity style={styles.fab}>
        <Plus color="#fff" size={24} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  list: {
    padding: 16,
    paddingBottom: 80,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateDesc: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rentalId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  totalText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0d74ce',
  },
  cardBody: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#475569',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0d74ce',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0d74ce',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});
