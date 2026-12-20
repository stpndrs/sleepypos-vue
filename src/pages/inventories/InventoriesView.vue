<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import axios from 'axios';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import { useToast } from '@/composables/useToast.js';

const { addToast } = useToast();

const searchQuery = ref('');
const currentPage = ref(1);
const perPage = ref(10);
const loading = ref(false);

const inventoriesData = ref([]);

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
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/inventories`, { params });
        const result = response.data.data;
        inventoriesData.value = (result.items || []).map((item) => ({
            id: item.id,
            kode: item.product?.code || '-',
            nama: item.product?.name || '-',
            qty: item.currentStock ?? 0,
            satuan: item.product?.unit || '-',
            catatan: '-',
        }));
        totalItems.value = result.meta?.total ?? 0;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data penyimpanan', 'danger');
        console.error('Gagal mengambil data penyimpanan:', error);
    } finally {
        loading.value = false;
    }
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
onBeforeUnmount(() => clearTimeout(searchTimer));
</script>

<template>
    <div class="page">
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Penyimpanan Barang</h1>
                <p class="page-description">List barang yang tersedia</p>
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <SearchInput
                    v-model="searchQuery"
                    placeholder="Cari berdasarkan nama atau kode barang"
                />
            </section>
            <section class="data">
                <ObjectTable
                    :head="['KODE BARANG', 'NAMA', 'QTY', 'SATUAN', 'CATATAN', 'AKSI']"
                    :items="inventoriesData"
                    :hide="['id', 'history']"
                    :loading="loading"
                >
                    <template #aksi="{ row }">
                        <div class="action-buttons">
                            <Link
                                route-name="detail-inventories-view"
                                :param="{ id: row.id }"
                                variant="primary-solid"
                                class="detail-icon"
                                aria-label="Detail Barang"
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
    </div>
</template>

<style scoped>
.page {
    display: flex;
    flex-direction: column;
    min-height: 100%;
}

.filters {
    width: 30%;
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

    .page-action .btn {
        display: block;
        text-align: center;
        width: 100%;
        box-sizing: border-box;
    }
}
</style>
