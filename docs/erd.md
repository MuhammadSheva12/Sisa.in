# ERD Sisa.in

```mermaid
erDiagram
  USERS ||--o{ CATEGORIES : owns
  USERS ||--o{ TRANSACTIONS : records
  USERS ||--o{ BUDGETS : sets
  USERS ||--o{ SAVINGS_GOALS : creates
  SAVINGS_GOALS ||--o{ SAVINGS_CONTRIBUTIONS : receives
  CATEGORIES ||--o{ TRANSACTIONS : classifies
  CATEGORIES ||--o{ BUDGETS : limits

  USERS {
    uuid id PK
    varchar name
    varchar email UK
    varchar password_hash
    timestamptz created_at
    timestamptz updated_at
  }
  CATEGORIES {
    uuid id PK
    uuid user_id FK
    varchar name
    CategoryType type
    boolean is_default
    timestamptz created_at
    timestamptz updated_at
  }
  TRANSACTIONS {
    uuid id PK
    uuid user_id FK
    uuid category_id FK
    CategoryType type
    integer amount
    date date
    varchar note
    timestamptz created_at
    timestamptz updated_at
  }
  BUDGETS {
    uuid id PK
    uuid user_id FK
    uuid category_id FK
    date month
    integer amount
    timestamptz created_at
    timestamptz updated_at
  }
  SAVINGS_GOALS {
    uuid id PK
    uuid user_id FK
    varchar name
    integer target_amount
    timestamptz created_at
    timestamptz updated_at
  }
  SAVINGS_CONTRIBUTIONS {
    uuid id PK
    uuid goal_id FK
    integer amount
    date date
    varchar note
    timestamptz created_at
    timestamptz updated_at
  }
```

`amount` dan `target_amount` menyimpan rupiah sebagai integer positif. `budgets.month` selalu tanggal pertama dalam bulan, sehingga satu budget per pengguna, kategori, dan bulan dapat ditegakkan dengan unique constraint. Setoran tabungan disimpan terpisah dari transaksi agar pemindahan ke tabungan tidak dihitung sebagai pengeluaran atau pemasukan.
