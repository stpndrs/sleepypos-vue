<script setup>
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import DateRangeInput from '@/components/DateRangeInput.vue';
import SearchInput from '@/components/SearchInput.vue';
import SelectInput from '@/components/SelectInput.vue';
import Button from '@/components/Button.vue';
import BackLink from '@/components/BackLink.vue';
import { useToast } from '@/composables/useToast.js';

const apiUrl = import.meta.env.VITE_APP_API_URL;
const { addToast } = useToast();

// Filter States
const startDate = ref('');
const endDate = ref('');
const searchQuery = ref('');
const selectedStatus = ref('');

// Status Options 
const statusOptions = ['draft', 'po', 'paid', 'cancel'];

// Data & Loading State
const transactions = ref([]);
const isLoading = ref(false);

function formatDate(dateString) {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatStatus(status) {
    if (!status) return '-';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

const exportReport = (format) => {
    const query = new URLSearchParams({ format });

    if (searchQuery.value.trim() !== '') {
        query.append('search', searchQuery.value.trim());
    }
    if (selectedStatus.value !== '') {
        query.append('status', selectedStatus.value.toLowerCase());
    }
    if (startDate.value !== '') {
        query.append('startDate', startDate.value);
    }
    if (endDate.value !== '') {
        query.append('endDate', endDate.value);
    }

    window.open(`${apiUrl}/sales/reports/export?${query.toString()}`, '_blank');
};

async function fetchTransactions() {
    isLoading.value = true;

    const params = {
        limit: 1000,
    };

    if (searchQuery.value.trim() !== '') {
        params.search = searchQuery.value.trim();
    }

    if (selectedStatus.value !== '') {
        params.status = selectedStatus.value.toLowerCase();
    }

    if (startDate.value !== '') {
        params.startDate = startDate.value;
    }

    if (endDate.value !== '') {
        params.endDate = endDate.value;
    }

    try {
        const response = await axios.get(`${apiUrl}/sales`, { params });
        const rawItems = response.data.data?.items || response.data.data || [];

        transactions.value = rawItems.map((item) => {
            const details = item.saleDetails || [];

            return {
                id: item.id,
                code: item.code || '-',
                status: formatStatus(item.status),
                customerName: item.customerName || item.cashier?.name || '-',
                paymentMethod: item.paymentMethod || item.payment_method || '-',
                date: formatDate(item.createdAt),
                notes: item.notes || '-',
                discount: item.discount || 0,
                items: details.map((detail) => {
                    const qty = detail.quantity || 0;
                    const unitPrice = detail.unitPrice ?? detail.price ?? detail.product?.price ?? 0;
                    const subTotal = detail.subTotal ?? detail.subtotal ?? (qty * unitPrice);

                    return {
                        name: detail.product?.name || '-',
                        qty,
                        unitPrice,
                        subTotal,
                    };
                }),
                totalPrice: item.totalPrice ?? 0,
            };
        });
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data laporan penjualan', 'danger');
        console.error('Gagal mengambil data laporan penjualan:', error);
    } finally {
        isLoading.value = false;
    }
}

watch([startDate, endDate, searchQuery, selectedStatus], () => {
    fetchTransactions();
});

onMounted(() => {
    fetchTransactions();
});
</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Laporan Penjualan</h1>
                <p class="page-description">Laporan penjualan transaksi</p>
            </div>
            <div class="page-action">
                <BackLink routeName="sales-view" variant="primary" label="Lihat semua transaksi" />
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <DateRangeInput v-model:startDate="startDate" v-model:endDate="endDate" />
                <SearchInput v-model="searchQuery"
                    placeholder="Cari data berdasarkan kode transaksi dan nama customer" />
                <SelectInput v-model="selectedStatus" placeholder="Pilih Status" :options="statusOptions" />
            </section>
            <section class="report-action">
                <Button variant="primary" @click="exportReport('xlsx')"><i class="bi bi-file-earmark-excel"></i> Export
                    Excel</Button>
                <Button variant="primary" @click="exportReport('pdf')"><i class="bi bi-file-earmark-pdf"></i> Export
                    PDF</Button>
            </section>
            <section class="data">
                <table>
                    <thead>
                        <tr>
                            <th>KODE</th>
                            <th>NAMA CUSTOMER</th>
                            <th>TANGGAL</th>
                            <th>PEMBAYARAN</th>
                            <th>CATATAN</th>
                            <th>NAMA ITEM</th>
                            <th>QTY</th>
                            <th>HARGA SATUAN</th>
                            <th>SUB TOTAL</th>
                            <th>DISCOUNT</th>
                            <th>TOTAL HARGA</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="isLoading">
                            <td colspan="11" class="text-center">Memuat data...</td>
                        </tr>
                        <tr v-else-if="transactions.length === 0">
                            <td colspan="11" class="text-center">Tidak ada data transaksi</td>
                        </tr>
                        <template v-else v-for="transaction in transactions" :key="transaction.id">
                            <tr v-for="(item, itemIndex) in transaction.items" :key="`${transaction.id}-${itemIndex}`">
                                <template v-if="itemIndex === 0">
                                    <td :rowspan="transaction.items.length">{{ transaction.code }}</td>
                                    <td :rowspan="transaction.items.length">{{ transaction.customerName }}</td>
                                    <td :rowspan="transaction.items.length">{{ transaction.date }}</td>
                                    <td :rowspan="transaction.items.length">{{ transaction.paymentMethod }}</td>
                                    <td :rowspan="transaction.items.length">{{ transaction.notes }}</td>
                                </template>

                                <td>{{ item.name }}</td>
                                <td>{{ item.qty }}</td>
                                <td>Rp {{ Number(item.unitPrice || 0).toLocaleString('id-ID') }}</td>
                                <td>Rp {{ Number(item.subTotal || 0).toLocaleString('id-ID') }}</td>

                                <template v-if="itemIndex === 0">
                                    <td :rowspan="transaction.items.length">
                                        Rp {{ Number(transaction.discount || 0).toLocaleString('id-ID') }}
                                    </td>
                                    <td :rowspan="transaction.items.length">
                                        Rp {{ Number(transaction.totalPrice || 0).toLocaleString('id-ID') }}
                                    </td>
                                </template>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </section>
        </section>
    </div>
</template>

<style scoped>
.data {
    margin-top: 30px;
    border: 1px solid #e0e0e0;
    border-radius: 12px;
    padding: 8px 16px;
    overflow-x: auto;
    width: 100%;
}

.report-action {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    gap: 10px;
    margin-top: 10px;
}

.report-action button {
    width: 100%;
}

table,
th,
td {
    font-family: 'Poppins', sans-serif;
}

table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
}

th {
    border-bottom: 1px solid #d0d0d0;
    padding: 10px;
    text-align: center;
    font-weight: normal;
}

td {
    padding: 10px;
    border-bottom: 1px solid #d9d9d9;
    text-align: center;
    word-wrap: break-word;
    white-space: normal;
    overflow-wrap: break-word;
    font-weight: 500;
}

@media (max-width: 991.98px) {
    .page-body .filters {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }

    .data {
        grid-template-columns: 1fr;
    }

    .page-header {
        flex-direction: column;
        align-items: flex-start;
    }

    .page-action {
        width: 100%;
    }

    .page-action .btn {
        display: block;
        text-align: center;
        width: 100%;
        box-sizing: border-box;
    }
}
</style>