<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { useToast } from '@/composables/useToast.js';
import Chart from '@/components/Chart.vue';
import SearchInput from '@/components/SearchInput.vue';
import DateRangeInput from '@/components/DateRangeInput.vue';
import ObjectTable from '@/components/Table.vue';

const router = useRouter();
const { addToast } = useToast();

const startDate = ref('');
const endDate = ref('');
const searchQuery = ref('');
const transactions = ref([]);

const salesSeries = ref([{ name: 'Penjualan', data: [] }]);
const salesCategories = ref([]);

const purchaseSeries = ref([{ name: 'Pembelian', data: [] }]);
const purchaseCategories = ref([]);


const goToDetail = (row) => {
  if (!row?.id) return;
  router.push({
    name: 'detail-sales-view',
    params: { id: row.id },
  });
};

const formatRupiah = (value) =>
  `Rp${Number(value ?? 0).toLocaleString('id-ID')}`;

const fetchDashboardData = async () => {
  try {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const response = await axios.get(
      `${import.meta.env.VITE_APP_API_URL}/dashboard`,
      {
        headers,
        params: {
          startDate: startDate.value || undefined,
          endDate: endDate.value || undefined,
        },
      }
    );

   
    const raw = response.data?.data ?? response.data;
    const data = raw?.items ?? raw;

    const salesChart = data?.salesChart ?? [];
    const purchasesChart = data?.purchasesChart ?? [];
    const recent = data?.recentTransactions ?? [];

    salesCategories.value = salesChart.map((item) => item.label);
    salesSeries.value = [
      {
        name: 'Penjualan',
        data: salesChart.map((item) => item.totalAmount),
      },
    ];

    purchaseCategories.value = purchasesChart.map((item) => item.label);
    purchaseSeries.value = [
      {
        name: 'Pembelian',
        data: purchasesChart.map((item) => item.totalAmount),
      },
    ];

    transactions.value = recent.map((item) => ({
      id: item.id,
      code: item.code ?? '-',
      customerName: item.customerName ?? '-',
      status: item.status ?? '-',
      total: item.totalPrice ?? 0,
    }));
  } catch (error) {
    addToast(
      error.response?.data?.message || 'Gagal mengambil data dashboard',
      'danger'
    );
    console.error('Gagal mengambil data dashboard:', error);
  }
};

const filteredTransactions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const data = q
    ? transactions.value.filter(
        (item) =>
          String(item.code ?? '').toLowerCase().includes(q) ||
          String(item.customerName ?? '').toLowerCase().includes(q)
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

onMounted(fetchDashboardData);

watch([startDate, endDate], () => {
  if ((startDate.value && endDate.value) || (!startDate.value && !endDate.value)) {
    fetchDashboardData();
  }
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
        <DateRangeInput
          v-model:startDate="startDate"
          v-model:endDate="endDate"
          label="cari data berdasarkan bulan"
        />
      </section>

      <section class="chart-grid">
        <div class="chart-card">
          <h2 class="chart-title">Data Penjualan</h2>
          <Chart
            id="Chart1"
            type="line"
            :series="salesSeries"
            :categories="salesCategories"
          />
        </div>

        <div class="chart-card">
          <h2 class="chart-title">Data Pembelian</h2>
          <Chart
            id="Chart2"
            type="line"
            :series="purchaseSeries"
            :categories="purchaseCategories"
          />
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
          <!-- belum works -->
            <template #aksi="{ row }">
              <button
                type="button"
                class="btn-arrow"
                :data-status="row.status?.toLowerCase()"
                aria-label="Lihat detail transaksi"
                @click="goToDetail(row)"
              >
                <i class="bi bi-arrow-up-right"></i>
              </button>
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
/* belum begitu rapih */
.table-section :deep(.btn-arrow) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background-color: #ff6200;
  color: #ffffff;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.15s ease;
}

.table-section :deep(.btn-arrow:hover) {
  background-color: #e55800;
}

.table-section :deep(.btn-arrow:active) {
  transform: scale(0.95);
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

.table-section :deep(tbody tr:has(.empty-row) td.empty-row) {
  grid-column: 1 / -1;
  order: 0;
  width: 100%;
  text-align: center;
  padding: 20px 10px;
}

.page-header {
  display: flex;
}

.chart-grid {
  font-family: 'poppins', sans-serif;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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