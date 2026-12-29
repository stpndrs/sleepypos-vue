<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import axios from 'axios';
import DateRangeInput from '@/components/DateRangeInput.vue';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import { useToast } from '@/composables/useToast.js';
import { getRole } from '@/lib/auth';

const { addToast } = useToast();
const isOwner = getRole() === 'owner';

const startDate = ref('');
const endDate = ref('');
const searchQuery = ref('');
const currentPage = ref(1);
const perPage = ref(10);
const loading = ref(false);

const stocks = ref([]);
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
    if (startDate.value) {
        params.startDate = startDate.value;
    }
    if (endDate.value) {
        params.endDate = endDate.value;
    }

    loading.value = true;
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/stocks`, { params });
        const result = response.data.data;

        stocks.value = (result.items || []).map((item) => ({
            id: item.id,
            code: item.inventory?.product?.code || '-',
            name: item.inventory?.product?.name || '-',
            qty: item.stock,
            unit: item.inventory?.product?.unit?.toUpperCase() || '-',
            date: item.datetime ? new Date(item.datetime).toLocaleDateString('id-ID') : '-',
            notes: item.notes || '-',
        }));
        totalItems.value = result.meta?.total ?? 0;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data riwayat stok', 'danger');
        console.error('Gagal mengambil data stok:', error);
    } finally {
        loading.value = false;
    }
}

let searchTimer;
watch([searchQuery, startDate, endDate], () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        if (currentPage.value !== 1) currentPage.value = 1;
        else fetchData();
    }, 500);
});

watch([currentPage, perPage], fetchData, { immediate: true });

onBeforeUnmount(() => {
    clearTimeout(searchTimer);
});
</script>

<template>
    <div class="page">
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Riwayat Penambahan Stok</h1>
            </div>
        </section>

        <section class="page-body">
            <section class="filters">
                <DateRangeInput v-model:startDate="startDate" v-model:endDate="endDate" />
                <SearchInput v-model="searchQuery" placeholder="Cari berdasarkan nama atau kode produk" />
                <div v-if="!isOwner" class="filters-action">
                    <Link routeName="create-stocks-view" variant="primary-solid">Tambah Stok</Link>
                </div>
            </section>

            <section class="data">
                <ObjectTable
                    :head="['KODE PRODUK', 'NAMA', 'QTY', 'SATUAN', 'TANGGAL', 'CATATAN', 'AKSI']"
                    :items="stocks"
                    :hide="['id']"
                    :loading="loading"
                >
                    <template #aksi="{ row }">
                        <div class="action-buttons">
                            <Link
                                v-if="!isOwner"
                                route-name="edit-stocks-view"
                                :param="{ id: row.id }"
                                variant="primary-solid"
                                aria-label="Edit stok"
                            >
                                <i class="bi bi-pencil"></i>
                            </Link>
                            <span v-else>-</span>
                        </div>
                    </template>
                </ObjectTable>
            </section>
        </section>

        <section class="page-footer">
            <div class="pagination-footer">
                <Pagination v-model:currentPage="currentPage" v-model:perPage="perPage" :totalPages="totalPages" />
            </div>
        </section>
    </div>
</template>

<style scoped>
.page {
    display: flex;
    flex-direction: column;
    min-height: 100%;
}

.filters {
    display: flex;
    align-items: flex-end;
    gap: 16px;
    width: 100%;
}

.filters-action {
    margin-left: auto;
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

.action-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
}

@media (max-width: 991.98px) {
    .page-body .filters {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }

    .filters-action {
        margin-left: 0;
        width: 100%;
    }

    .filters-action :deep(.btn) {
        display: block;
        text-align: center;
        width: 100%;
    }
}
</style>