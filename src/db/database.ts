import { type SQLiteDatabase } from 'expo-sqlite';

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  const DATABASE_VERSION = 3;
  let result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentDbVersion = result?.user_version ?? 0;

  if (currentDbVersion >= DATABASE_VERSION) {
    return;
  }

  if (currentDbVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';

      CREATE TABLE IF NOT EXISTS Inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        total_quantity INTEGER NOT NULL,
        price_per_unit REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS Customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        address TEXT
      );

      CREATE TABLE IF NOT EXISTS Rentals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER,
        status TEXT NOT NULL, -- 'COTIZACION', 'PRESTADO', 'DEVUELTO'
        rental_date TEXT,
        return_date TEXT,
        total_amount REAL,
        FOREIGN KEY (customer_id) REFERENCES Customers(id)
      );

      CREATE TABLE IF NOT EXISTS RentalItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rental_id INTEGER,
        inventory_id INTEGER,
        quantity INTEGER NOT NULL,
        price REAL NOT NULL,
        FOREIGN KEY (rental_id) REFERENCES Rentals(id),
        FOREIGN KEY (inventory_id) REFERENCES Inventory(id)
      );

      -- Insertar datos de prueba
    `);

    currentDbVersion = 1;
  }

  if (currentDbVersion === 1) {
    // Migración para borrar los datos de prueba que se insertaron originalmente
    await db.execAsync(`
      DELETE FROM Inventory;
      DELETE FROM Customers;
      DELETE FROM Rentals;
      DELETE FROM RentalItems;
    `);
    currentDbVersion = 2;
  }

  if (currentDbVersion === 2) {
    // Agregar columna para guardar la ruta local de la imagen
    await db.execAsync(`
      ALTER TABLE Inventory ADD COLUMN image_uri TEXT;
    `);
    currentDbVersion = 3;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

/*

      INSERT INTO Inventory (name, total_quantity, price_per_unit) VALUES ('Silla Plegable Blanca', 100, 10.0);
      INSERT INTO Inventory (name, total_quantity, price_per_unit) VALUES ('Mesa Redonda', 20, 50.0);
      INSERT INTO Inventory (name, total_quantity, price_per_unit) VALUES ('Mantel Blanco', 20, 25.0);

      INSERT INTO Customers (name, phone) VALUES ('Juan Pérez', '555-0101');
*/