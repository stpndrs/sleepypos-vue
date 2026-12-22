<script setup>
import { ref, computed, watch, onBeforeUnmount, onMounted } from 'vue';
import axios from 'axios';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import { useToast } from '@/composables/useToast.js';
import { getRole } from '@/lib/auth';

const { addToast } = useToast();
const isOwner = getRole() === 'owner';

function formatRupiah(value) {
    return 'Rp' + new Intl.NumberFormat('id-ID').format(value ?? 0);
}

function resolveImageUrl(path) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${path}`;
}

const searchQuery = ref('');
const currentPage = ref(1);
const perPage = ref(10);
const loading = ref(false);

const purchasesData = ref([]);

const totalItems = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)));

async function fetchData() {
    const params = {
        page: currentPage.value,
        limit: perPage.value,
    };

    if (searchQuery.value.trim() !== '') {
        params.search = searchQuery.value.trim();
    }

    loading.value = true;
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/purchases`, { params });
        const result = response.data.data;

        purchasesData.value = (result.items || []).map((item) => ({
            id: item.id,
            kode: item.code,
            tanggal: item.date ? new Date(item.date).toLocaleDateString('id-ID') : '-',
            nama: item.buyerName || '-',
            catatan: item.notes || '-',
            total: item.totalPayyed,
            bukti: resolveImageUrl(item.paymentProof),
            items: [],
        }));
        totalItems.value = result.meta?.total ?? 0;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data pembelian', 'danger');
        console.error('Gagal mengambil data pembelian:', error);
    } finally {
        loading.value = false;
    }
}

const proofUrl = ref(null);

function openProof(url) {
    proofUrl.value = url;
}

function closeProof() {
    proofUrl.value = null;
}

function onKeydown(event) {
    if (event.key === 'Escape') closeProof();
}

let searchTimer;
watch(searchQuery, () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        if (currentPage.value !== 1) currentPage.value = 1;
        else fetchData();
    }, 1000);
});
watch([currentPage, perPage], fetchData, { immediate: true });
onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => {
    clearTimeout(searchTimer);
    document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
    <div class="page">
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Daftar Transaksi Pembelian</h1>
                <p class="page-description">Riwayat pembelian bahan dan alat pada sleepy-pos</p>
            </div>
            <div class="page-action">
                <Link v-if="!isOwner" routeName="report-purchases-view" variant="primary"
                    ><i class="bi bi-bar-chart-steps"></i> Lihat Laporan Pembelian</Link
                >
                <Link v-if="!isOwner" routeName="create-purchases-view" variant="primary">Tambah Pembelian</Link>
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <SearchInput
                    v-model="searchQuery"
                    placeholder="Cari data berdasarkan nama atau kode produk"
                />
            </section>
            <section class="data">
                <ObjectTable
                    :head="[
                        'KODE TRANSAKSI',
                        'TANGGAL',
                        'NAMA PEMBELI',
                        'CATATAN',
                        'TOTAL HARGA',
                        'BUKTI PEMBAYARAN',
                        'AKSI',
                    ]"
                    :items="purchasesData"
                    :hide="['id', 'items']"
                    :loading="loading"
                >
                    <template #cell-total="{ row }">{{ formatRupiah(row.total) }}</template>
                    <template #cell-bukti="{ row }">
                        <div class="action-buttons">
                            <button
                                v-if="row.bukti"
                                type="button"
                                class="edit-icon proof-btn"
                                aria-label="Lihat bukti pembayaran"
                                @click="openProof(row.bukti)"
                            >
                                <i class="bi bi-image"></i>
                            </button>
                            <span v-else>-</span>
                        </div>
                    </template>
                    <template #aksi="{ row }">
                        <div class="action-buttons">
                            <Link
                                v-if="!isOwner"
                                route-name="edit-purchases-view"
                                :param="{ id: row.id }"
                                variant="primary-solid"
                                class="edit-icon"
                                aria-label="Edit pembelian"
                            >
                                <i class="bi bi-pencil"></i>
                            </Link>
                            <Link
                                route-name="detail-purchases-view"
                                :param="{ id: row.id }"
                                variant="primary-solid"
                                class="detail-icon"
                                aria-label="Detail pembelian"
                            >
                                <i class="bi bi-eye"></i>
                            </Link>
                        </div>
                    </template>
                </ObjectTable>
            </section>
        </section>
        <section class="page-footer">
            <div class="pagination-footer">
                <Pagination
                    v-model:currentPage="currentPage"
                    v-model:perPage="perPage"
                    :totalPages="totalPages"
                />
            </div>
        </section>

        <Teleport to="body">
            <div v-if="proofUrl" class="proof-overlay" @click.self="closeProof">
                <div class="proof-modal">
                    <button
                        type="button"
                        class="proof-close"
                        aria-label="Tutup"
                        @click="closeProof"
                    >
                        &times;
                    </button>
                    <img :src="proofUrl" alt="Bukti pembayaran" />
                </div>
            </div>
        </Teleport>
    </div>
</template>

<style scoped>
.page {
    display: flex;
    flex-direction: column;
    min-height: 100%;
}

.filters {
    width: 30px;
}

.data {
    margin-top: 20px;
    contain: inline-size;
    overflow-x: auto;
}

.pagination-footer {
    margin-top: auto;
    display: flex;
    justify-content: flex-end;
}

.action-buttons .edit-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    font-size: 16px;
    border-radius: 10px;
    color: #ffffff;
    background-color: #ff6200;
    text-decoration: none;
    border: none;
    padding: 0;
    transition:
        background-color 0.2s,
        opacity 0.2s;
}

.action-buttons .edit-icon:hover {
    background-color: #e05200;
}

.action-buttons .detail-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    font-size: 16px;
    border-radius: 10px;
    color: #ffffff;
    background-color: #ff6200;
    text-decoration: none;
    border: none;
    padding: 0;
    transition:
        background-color 0.2s,
        opacity 0.2s;
}

.action-buttons .detail-icon:hover {
    background-color: #e05200;
}

.action-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
}

.proof-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.proof-modal {
    position: relative;
    background-color: #ffffff;
    border-radius: 12px;
    padding: 16px;
    max-width: 80vw;
    max-height: 80vh;
}

.proof-modal img {
    display: block;
    max-width: 76vw;
    max-height: 74vh;
    object-fit: contain;
    border-radius: 8px;
}

.proof-close {
    position: absolute;
    top: -12px;
    right: -12px;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 50%;
    background-color: #ff6200;
    color: #ffffff;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
    transition: background-color 0.2s;
}

.proof-close:hover {
    background-color: #e05200;
}

@media (max-width: 991.98px) {
    .page-body .filters {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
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
