<script setup>
import { ref,computed } from 'vue';
import InputDate from '@/components/InputDate.vue';
import Chart from '@/components/Chart.vue';
import TableComponent from '@/components/TableComponent.vue';
import SearchInput  from '@/components/SearchInput.vue';
import DateRangeInput from '@/components/DateRangeInput.vue';
import ObjectTable from '@/components/Table.vue';
import { Filler } from 'chart.js';



const searchQuery = ref('');

const transactions = ref([
  { id: 1,
    code: 'P0013',
    customerName: 'Nikki', 
    status: 'Paid', 
    total: 18000 
  },
  { id: 2,
    code: 'P0012',
    customerName: 'Zoe',
    status: 'Paid',
    total: 18000 
  },
  { id: 3,
    code: 'P0013',
    customerName: 'Nikki', 
    status: 'Paid', 
    total: 18000 
  },
  { id: 4,
    code: 'P0012',
    customerName: 'Zoe',
    status: 'Paid',
    total: 18000 
  },
  { id: 5,
    code: 'P0013',
    customerName: 'Nikki', 
    status: 'pending', 
    total: 18000 
  },
  { id: 6,
    code: 'P0012',
    customerName: 'Zoe',
    status: 'pending',
    total: 18000 
  },
  
]);

const formatRupiah = (value) => `Rp${value.toLocaleString('id-ID')}`;

const filteredTransactions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const data = q
    ? transactions.value.filter(
        (item) =>
          item.code.toLowerCase().includes(q) ||
          item.customerName.toLowerCase().includes(q)
      )
    : transactions.value;

  return data.map((item) => ({
    id: item.id,
    code: item.code,
    customerName: item.customerName,
    status: item.status,
    total: formatRupiah(item.total),
  }));
});
</script>

<template>
  <div class="page-container">

  <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Dashboard</h1>

            </div>
        </section>
   <section class="page-body">
    <section class="filters">
                <DateRangeInput v-model:startDate="startDate" v-model:endDate="endDate" label="cari data berdasarkan bulan"/>
                
            </section>

    <section class="chart-grid">

      <div class="chart-card">

        <h2 class="chart-title">Data Penjualan</h2>
        <Chart id="Chart1" type="line" />

      </div>

      <div class="chart-card">

        <h2 class="chart-title">Data Pembelian</h2>
        <Chart id="Chart2" type="line" />

      </div>
    </section>

    <section class="table-grid">
  <div class="header-table">
    <h2 class="table-title">Transaksi Terbaru</h2>
    <div class="filters">
      <SearchInput
        v-model="searchQuery"
        placeholder="Cari berdasarkan kode transaksi atau nama pelanggan"
      />
    </div>
  </div>

  <div class="table-section">
    <ObjectTable
      :head="['#', 'KODE TRANSAKSI', 'NAMA CUSTOMER', 'STATUS', 'TOTAL HARGA']"
      :items="filteredTransactions"
      :hide="['id']"
    >
      <template #aksi="{ row }">
  <button
    type="button"
    class="btn-arrow"
    :data-status="row.status?.toLowerCase()"
    aria-label="Lihat detail transaksi"
  >
    <i class="bi bi-arrow-up-right"></i>
  </button>
</template>

      <template #status="{ row }">
        <span class="status-badge" :class="row.status.toLowerCase()">
          {{ row.status }}
        </span>
      </template>
    </ObjectTable>
  </div>
</section>
  </section>
</div>


  
</template>
<style scoped>
.page-container {
  background-color: #ffffff;
  min-height: 100px;
  box-sizing: border-box;
}
.header-body,
.page-body,
.chart-card,
.table-grid,
.table-section {
  box-sizing: border-box;
  min-width: 0;
}

.page-body {
  display: flex;
  flex-direction: column; 
  gap: 24px; 
  padding: 0 24px 24px 24px;
}

.header-table {
  font-family: 'poppins', sans-serif;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px; 

}

.table-grid {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 20px;
}
.table-section {
  width: 100%;
  overflow-x: auto;
}

.table-section :deep(tbody td:nth-child(3)) {
  justify-self: center;
  width: fit-content;
  padding: 5px 18px;
  border-radius: 999px;
  background-color: #6b7280;
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
}

.table-section :deep(tbody tr:has([data-status="paid"]) td:nth-child(3)) {
  background-color: #24682b;
}

.table-section :deep(tbody tr:has([data-status="pending"]) td:nth-child(3)) {
  background-color: #dc2626;
}

.table-section :deep(thead tr),
.table-section :deep(tbody tr) {
  display: grid;
  grid-template-columns: 56px 1fr 1fr 1fr 1fr;
  align-items: center;
}

.table-section :deep(thead tr) {
  border-bottom: 1px solid #c9c9c9;
}

.table-section :deep(tbody tr) {
  border-bottom: 1px solid #e5e7eb;
}

.table-section :deep(tbody tr:last-child) {
  border-bottom: none;
}

.table-section :deep(thead th) {
  font-size: 12px;
  font-weight: 500;
  color: #111827;
  text-transform: uppercase;
  text-align: center;
  padding: 12px 10px;
  border-bottom: none;
  white-space: nowrap;
}

.table-section :deep(tbody td) {
  font-size: 13.5px;
  font-weight: 500;
  color: #111827;
  text-align: center;
  padding: 12px 10px;
  border-bottom: none;
}

.table-section :deep(th:first-child) {
  text-align: left;
}

.table-section :deep(tbody td:last-child) {
  order: -1;
  text-align: left;
}

.table-section :deep(tbody td:nth-child(3)) {
  justify-self: center;
  width: fit-content;
  padding: 5px 18px;
  border-radius: 999px;
  background-color: #24682b;
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
}

.header-body {
  background-color: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
}

.page-header {
  display: flex;
}

.title {
  font-size: 28px;
  font-weight: 700;
  margin: 0;
}

.filter-month {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chart-grid {
  font-family: 'poppins', sans-serif;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.chart-card {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 20px;
}
@media screen and (max-width: 768px) {
  .page-container,
  .page-body {
    padding: 10px;
    width: 100%;
    max-width: 100vw;
    box-sizing: border-box;
    overflow-x: hidden;
  }

  .chart-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .header-table {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .header-table > * {
    width: 100%;
  }

  .chart-card {
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
    padding: 12px;
    overflow: hidden;
  }

  .chart-card > * {
    max-width: 100%;
  }

  .table-grid {
    width: 100%;
    max-width: 100%;
    min-width: 0; 
    box-sizing: border-box;
    padding: 12px; 
    overflow: hidden; 
  }

  .table-section {
    width: 100%;
    max-width: 100%;
    display: block;
    overflow-x: hidden; 
  }


  .table-section :deep(th),
  .table-section :deep(td) {
    font-size: 9px !important; 
    padding: 6px 4px !important;
    word-wrap: break-word !important; 
    white-space: normal !important; 
    text-align: left; 
  }
}
</style>