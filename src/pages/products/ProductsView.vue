<script setup>
import { ref, watch } from 'vue';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import { useRouter } from 'vue-router';
import Button from '@/components/Button.vue';
import SelectInput from '@/components/SelectInput.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import axios from 'axios';
import { useToast } from '@/composables/useToast';
import { getRole } from '@/lib/auth';

const isOwner = getRole() === 'owner';
function formatRupiah(value) {
    return 'Rp' + new Intl.NumberFormat('id-ID').format(value ?? 0);
}
const { addToast } = useToast();
const router = useRouter();
const searchQuery = ref('');
const currentPage = ref(1);
const perPage = ref(10);
const selectedCategory = ref('');
const categoryOptions = ['makanan', 'minuman', 'paket'];

const products = ref([]);
const totalItems = ref(0);
const totalPages = ref(1);

const showStatusConfirm = ref(false);
const selectedProduct = ref(null);
const isTogglingStatus = ref(false);

async function fetchData() {
    const params = {
        page: currentPage.value,
        limit: perPage.value,
        category: selectedCategory.value
    };

    if (searchQuery.value.trim() !== '') {
        params.search = searchQuery.value.trim();
    }

    if (selectedCategory.value !== '') {
        params.category = selectedCategory.value;
    }

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/products`, { params });
        const result = response.data.data;
        const meta = result.meta;

        products.value = result.items;
        totalItems.value = meta.total;
        totalPages.value = meta.totalPages;
    } catch (error) {
        console.error('Gagal mengambil data produk:', error);
    }
}

watch([currentPage, perPage], fetchData, { immediate: true });

let searchTimeout = null;
watch([searchQuery, selectedCategory], () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        if (currentPage.value !== 1) {
            currentPage.value = 1;
        } else {
            fetchData();
        }
    }, 300);
});

function resolveImageUrl(path) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${path}`;
}

const imageUrl = ref(null);

function openImage(url) {
    imageUrl.value = resolveImageUrl(url);
}

function closeImage() {
    imageUrl.value = null;
}

function openStatusConfirm(row) {
    selectedProduct.value = row;
    showStatusConfirm.value = true;
}

async function confirmToggleStatus() {
    if (!selectedProduct.value) return;

    isTogglingStatus.value = true;
    try {
        const a = await axios.patch(
            `${import.meta.env.VITE_APP_API_URL}/products/${selectedProduct.value.id}/status`,
            {
                isActive: !selectedProduct.value.isActive,
            }
        );
        await fetchData();
        addToast(a.data.message, 'success');
        showStatusConfirm.value = false;
    } catch (e) {
        addToast(e.response?.data?.message || 'Gagal mengubah status produk', 'danger');
        console.error(e.response);
    } finally {
        isTogglingStatus.value = false;
    }
}
</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Daftar produk</h1>
                <p class="page-description">Daftar produk penjualan</p>
            </div>
            <div class="page-action" v-show="isOwner">
                <Link routeName="create-products-view" variant="primary">Tambah produk</Link>
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <SearchInput v-model="searchQuery" placeholder="Cari data berdasarkan nama atau kode produk" />
                <SelectInput v-model="selectedCategory" placeholder="Pilih Kategori Makanan"
                    :options="categoryOptions" />
            </section>
            <section class="data">
                <ObjectTable :head="isOwner ? [
                    'KODE PRODUK',
                    'NAMA',
                    'HARGA',
                    'SATUAN',
                    'KATEGORI',
                    'FOTO PRODUK',
                    'CATATAN',
                    'AKSI',
                ] : [
                    'KODE PRODUK',
                    'NAMA',
                    'HARGA',
                    'SATUAN',
                    'KATEGORI',
                    'FOTO PRODUK',
                    'CATATAN',
                ]" :items="products" :hide="['id', 'isActive', 'inventories']">
                    <template #cell-price="{ row }">{{ formatRupiah(row.price) }}</template>
                    <template #cell-images="{ row }">
                        <div class="action-buttons">
                            <Button v-if="row.images" variant="primary-solid" @click="openImage(row.images)">
                                <i class="bi bi-image"></i>
                            </Button>
                            <span v-else>-</span>
                        </div>
                    </template>
                    <template v-if="isOwner" #aksi="{ row }">
                        <div class="action-buttons">
                            <Button variant="primary-solid"
                                @click="router.push({ name: 'edit-products-view', params: { id: row.id } })">
                                <i class="bi bi-pencil"></i>
                            </Button>
                            <Button :variant="row.isActive ? 'primary-solid' : 'border-danger'"
                                @click="openStatusConfirm(row)">
                                <i class="bi bi-power"></i>
                            </Button>
                        </div>
                    </template>
                </ObjectTable>
            </section>
        </section>
        <section class="page-footer">
            <div class="pagination-container">
                <Pagination v-model:currentPage="currentPage" v-model:perPage="perPage" :totalPages="totalPages" />
            </div>
        </section>

        <!-- Modal Preview Gambar -->
        <Teleport to="body">
            <div v-if="imageUrl" class="image-overlay" @click.self="closeImage">
                <div class="image-modal">
                    <button type="button" class="image-close" aria-label="Tutup" @click="closeImage">
                        &times;
                    </button>
                    <img :src="imageUrl" alt="Gambar produk" />
                </div>
            </div>
        </Teleport>

        <ConfirmModal v-model="showStatusConfirm"
            :title="selectedProduct?.isActive ? 'Nonaktifkan Produk?' : 'Aktifkan Produk?'"
            :message="`Apakah Anda yakin ingin ${selectedProduct?.isActive ? 'menonaktifkan' : 'mengaktifkan'} produk ${selectedProduct?.name || ''}?`"
            :confirm-text="selectedProduct?.isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'" cancel-text="Batal"
            :confirm-variant="selectedProduct?.isActive ? 'danger' : 'primary-solid'" :loading="isTogglingStatus"
            @confirm="confirmToggleStatus" />
    </div>
</template>

<style scoped>
.data {
    margin-top: 20px;
    contain: inline-size;
    overflow-x: auto;
}

.filters {
    width: 50%;
}

.pagination-container {
    margin-top: auto;
    display: flex;
    justify-content: flex-end;
}

.action-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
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

    .filters {
        width: 100%;
    }
}
</style>