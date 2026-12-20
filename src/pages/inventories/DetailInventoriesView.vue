<script setup>
import { watch, ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import ObjectTable from '@/components/Table.vue';
import { useToast } from '@/composables/useToast.js';

const route = useRoute();
const { addToast } = useToast();

const current = ref(null);
const loading = ref(false);

const head = ['Jenis', 'Qty', 'Satuan', 'Tanggal'];

function formatDate(value) {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

const rows = computed(() =>
    (current.value?.history ?? []).map((item) => ({
        jenis: item.type === 'production' ? 'Produksi' : 'Penjualan',
        Qty: item.qty,
        Satuan: item.units || current.value?.satuan || '-',
        Tanggal: formatDate(item.date),
    })),
);

async function loadInventory(id) {
    if (!id) return;
    loading.value = true;
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/inventories/${id}`);
        const data = response.data.data.items || response.data.data;
        current.value = {
            kode: data.product?.code || '-',
            nama: data.product?.name || '-',
            catatan: '-',
            qty: data.currentStock ?? 0,
            satuan: data.product?.unit || '-',
            history: data.history || [],
        };
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil detail penyimpanan', 'danger');
        console.error('Gagal mengambil detail penyimpanan:', error);
    } finally {
        loading.value = false;
    }
}

watch(() => route.params.id, loadInventory, { immediate: true });
</script>

<template>
    <div class="page">
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Detail Barang</h1>
            </div>
        </section>
        <section class="page-action">
            <BackLink label="Lihat semua barang" routeName="inventories-view" variant="primary" />
        </section>
        <section v-if="loading" class="page-body">
            <p class="empty-state">Memuat data...</p>
        </section>
        <section v-else-if="current" class="page-body">
            <div class="detail">
                <p class="section-label">Detail Barang</p>
                <div class="detail-list">
                    <div class="detail-row">
                        <p class="label">Kode barang</p>
                        <p class="value">
                            <strong>{{ current.kode }}</strong>
                        </p>
                    </div>
                    <div class="detail-row">
                        <p class="label">Nama barang</p>
                        <p class="value">{{ current.nama }}</p>
                    </div>
                    <div class="detail-row">
                        <p class="label">Catatan</p>
                        <p class="value">{{ current.catatan }}</p>
                    </div>
                    <div class="detail-row">
                        <p class="label">Stock Saat Ini</p>
                        <p class="value">
                            <strong>{{ current.qty }}</strong> {{ current.satuan }}
                        </p>
                    </div>
                </div>
            </div>
            <div class="history-detail">
                <p class="section-label">Riwayat Aktifitas Barang</p>
                <div class="table-wrapper">
                    <ObjectTable :head="head" :items="rows" :loading="loading"></ObjectTable>
                </div>
            </div>
        </section>
        <section v-else class="page-body">
            <p class="empty-state">
                <i class="bi bi-exclamation-circle"></i>
                Data barang tidak ditemukan.
            </p>
        </section>
    </div>
</template>

<style scoped>
* {
    font-family: 'Poppins', sans-serif;
}

strong {
    font-weight: 600;
}
.page-action {
    margin-bottom: 15px;
    display: flex;
    justify-content: left;
}

.page-body {
    padding: 0 15px;
}

.section-label {
    margin: 0;
    padding: 8px 0 4px;
    font-size: 14px;
    color: #6b6b6b;
}

.detail-list {
    display: flex;
    flex-direction: column;
    margin-top: 8px;
    gap: 10px;
    font-size: 18px;
}

.detail-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.detail-row p {
    margin: 0;
}

.detail-row .label {
    font-weight: 500;
    flex-shrink: 0;
    font-size: 20px;
}

.detail-row .value {
    min-width: 0;
    font-weight: 400;
    font-size: 20px;
    text-align: right;
    overflow-wrap: anywhere;
}

.history-detail {
    margin-top: 8px;
}

.table-wrapper {
    width: 100%;
    max-width: 100%;
    contain: inline-size;
}

@media (max-width: 991.98px) {
    .page-header {
        flex-direction: column;
        align-items: flex-start;
    }

    .detail-list {
        font-size: 16px;
        gap: 10px;
    }

    .detail-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 0px;
    }

    .detail-row .value {
        text-align: left;
    }
}
</style>
