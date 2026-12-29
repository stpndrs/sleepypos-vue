<script setup>
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import DateRangeInput from '@/components/DateRangeInput.vue';
import SearchInput from '@/components/SearchInput.vue';
import SelectInput from '@/components/SelectInput.vue';
import TransactionCard from '@/components/TransactionCard.vue';
import Link from '@/components/Link.vue';
import { useToast } from '@/composables/useToast.js';
import { getRole } from '@/lib/auth';

const isOwner = getRole() === 'owner';
const { addToast } = useToast();

// Filter States
const startDate = ref('');
const endDate = ref('');
const searchQuery = ref('');
const selectedStatus = ref('');

const statusOptions = ['draft', 'po', 'paid', 'cancel'];

const transactions = ref([]);
const isLoading = ref(false);
const isCancelingId = ref(null);

function formatDate(dateString) {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function formatStatus(status) {
    if (!status) return '-';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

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
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/sales`, { params });
        const rawItems = response.data.data?.items || response.data.data || [];

        transactions.value = rawItems.map((item) => ({
            id: item.id,
            code: item.code,
            status: formatStatus(item.status),
            customerName: item.customerName || item.cashier?.name || '',
            date: formatDate(item.createdAt),
            items: (item.saleDetails || []).map((detail) => ({
                name: detail.product?.name || '-',
                qty: detail.quantity,
            })),
            totalPrice: item.totalPrice,
            raw: item,
        }));
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data transaksi', 'danger');
        console.error('Gagal mengambil data transaksi:', error);
    } finally {
        isLoading.value = false;
    }
}

// Fungsi Cancel Transaksi (PATCH /sales/:id/cancel)
async function handleCancelTransaction(transaction) {
    const saleId = typeof transaction === 'object' ? transaction.id : transaction;
    if (!saleId || isCancelingId.value === saleId) return;

    const confirmed = window.confirm('Apakah Anda yakin ingin membatalkan transaksi ini?');
    if (!confirmed) return;

    isCancelingId.value = saleId;
    try {
        const response = await axios.patch(
            `${import.meta.env.VITE_APP_API_URL}/sales/${saleId}/cancel`,
            { status: 'cancel' }
        );

        addToast(response.data?.message || 'Transaksi berhasil dibatalkan!', 'success');
        await fetchTransactions();
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal membatalkan transaksi', 'danger');
        console.error('Gagal membatalkan transaksi:', error);
    } finally {
        isCancelingId.value = null;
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
                <h1 class="page-title">Daftar Riwayat Transaksi</h1>
                <p class="page-description">Riwayat transaksi penjualan pada sleepy-pos</p>
            </div>
            <div class="page-action">
                <Link v-show="isOwner" routeName="report-sales-view" variant="primary"><i
                        class="bi bi-bar-chart-steps"></i> Lihat
                    Laporan Penjualan</Link>
                <Link routeName="create-sales-view" variant="primary">Tambah Transaksi</Link>
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <DateRangeInput v-model:startDate="startDate" v-model:endDate="endDate" />
                <SearchInput v-model="searchQuery"
                    placeholder="Cari data berdasarkan kode transaksi dan nama customer" />
                <SelectInput v-model="selectedStatus" placeholder="Pilih Status" :options="statusOptions" />
            </section>
            <section class="data">
                <TransactionCard v-for="item in transactions" :key="item.id" :transaction="item"
                    :is-canceling="isCancelingId === item.id" @cancel="handleCancelTransaction" />
            </section>
        </section>
    </div>
</template>

<style scoped>
.data {
    display: grid;
    grid-template-columns: repeat(4, minmax(220px, 1fr));
    gap: 16px;
    margin-top: 20px;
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