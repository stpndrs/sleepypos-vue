<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import axios from 'axios';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import Button from '@/components/Button.vue';
import { useToast } from '@/composables/useToast.js';
import { getRole } from '@/lib/auth';

const { addToast } = useToast();
const isOwner = getRole() === 'owner';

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
const imageUrl = ref(null);

const customers = ref([]);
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
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/customers`, { params });
        const result = response.data.data;

        customers.value = (result.items || []).map((item, index) => ({
            no: (currentPage.value - 1) * perPage.value + index + 1,
            name: item.name || '-',
            prodi: item.studyProgram || '-',
            angkatan: item.cohortYear || '-',
            notes: item.notes || '-',
            phone: item.phoneNumber || '-',
            photo: resolveImageUrl(item.photo),
            id: item.id,
        }));
        totalItems.value = result.meta?.total ?? 0;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data pelanggan', 'danger');
        console.error('Gagal mengambil data pelanggan:', error);
    } finally {
        loading.value = false;
    }
}

function openImage(url) {
    imageUrl.value = url;
}

function closeImage() {
    imageUrl.value = null;
}

function onKeydown(event) {
    if (event.key === 'Escape') closeImage();
}

async function deleteCustomer(id) {
    if (!confirm('Apakah anda yakin ingin menghapus data pelanggan ini?')) return;

    try {
        const response = await axios.delete(`${import.meta.env.VITE_APP_API_URL}/customers/${id}`);
        addToast(response.data.message || 'Data pelanggan berhasil dihapus', 'success');

        if (customers.value.length === 1 && currentPage.value > 1) {
            currentPage.value -= 1;
        } else {
            await fetchData();
        }
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal menghapus data pelanggan', 'danger');
        console.error('Gagal menghapus data pelanggan:', error);
    }
}

let searchTimer;
watch(searchQuery, () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        if (currentPage.value !== 1) currentPage.value = 1;
        else fetchData();
    }, 500);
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
                <h1 class="page-title">Daftar Pelanggan</h1>
            </div>
            <div v-if="!isOwner" class="page-action">
                <Link routeName="create-customers-view" variant="primary">Tambah Pelanggan</Link>
            </div>
        </section>

        <section class="page-body">
            <section class="filters">
                <SearchInput v-model="searchQuery" placeholder="Cari berdasarkan nama atau nomor telepon pelanggan" />
            </section>
            <section class="data">
                <ObjectTable
                    :head="[
                        'NO',
                        'NAME',
                        'PROGRAM STUDI',
                        'ANGKATAN',
                        'KETERANGAN',
                        'PHONE NUMBER',
                        'FOTO PELANGGAN',
                        'AKSI',
                    ]"
                    :items="customers"
                    :hide="['id']"
                    :loading="loading"
                >
                    <template #cell-photo="{ row }">
                        <div class="action-buttons">
                            <Button
                                v-if="row.photo"
                                variant="primary-solid"
                                aria-label="Lihat foto pelanggan"
                                @click="openImage(row.photo)"
                            >
                                <i class="bi bi-image"></i>
                            </Button>
                            <span v-else>-</span>
                        </div>
                    </template>
                    <template #aksi="{ row }">
                        <div class="action-buttons">
                            <template v-if="!isOwner">
                                <Link
                                    route-name="edit-customers-view"
                                    :param="{ id: row.id }"
                                    variant="primary-solid"
                                    aria-label="Edit pelanggan"
                                >
                                    <i class="bi bi-pencil"></i>
                                </Link>
                                <Button
                                    variant="border-danger"
                                    aria-label="Hapus pelanggan"
                                    @click="deleteCustomer(row.id)"
                                >
                                    <i class="bi bi-trash"></i>
                                </Button>
                            </template>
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

        <Teleport to="body">
            <div v-if="imageUrl" class="image-overlay" @click.self="closeImage">
                <div class="image-modal">
                    <button type="button" class="image-close" aria-label="Tutup" @click="closeImage">
                        &times;
                    </button>
                    <img :src="imageUrl" alt="Foto pelanggan" />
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
    width: 35%;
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
    gap: 6px;
}

.image-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.image-modal {
    position: relative;
    background-color: #ffffff;
    border-radius: 12px;
    padding: 16px;
    max-width: 80vw;
    max-height: 80vh;
}

.image-modal img {
    display: block;
    max-width: 76vw;
    max-height: 74vh;
    object-fit: contain;
    border-radius: 8px;
}

.image-close {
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

.image-close:hover {
    background-color: #e05200;
}

@media (max-width: 991.98px) {
    .page-body .filters {
        width: 100%;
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