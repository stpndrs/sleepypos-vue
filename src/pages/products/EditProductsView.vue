<script setup>
import Button from '@/components/Button.vue'
import InputFile from '@/components/InputFile.vue'
import InputText from '@/components/InputText.vue'
import SelectInput from '@/components/SelectInput.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const { addToast } = useToast()
const router = useRouter()
const route = useRoute()
const categories = ref(['makanan', 'minuman', 'paket'])
const units = ref(['pcs', 'pack'])

const errors = ref({})

const category = ref('')
const unit = ref('')
const name = ref('')
const price = ref()
const notes = ref('')

const isRemovingImage = ref(false)
const selectedFile = ref(null)
const existingImagePath = ref(null)
const uploadedPath = ref(null)

function resolveImageUrl(path) {
    if (!path) return null
    if (path.startsWith('http')) return path
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '')
    return `${baseUrl}${path}`
}

async function fetchData() {
    try {
        const res = await axios.get(`${import.meta.env.VITE_APP_API_URL}/products/${route.params.id}`)
        const result = res.data.data?.items || res.data.data

        name.value = result.name
        unit.value = result.unit
        category.value = result.category
        price.value = result.price
        notes.value = result.notes || ''

        if (result.images) {
            existingImagePath.value = result.images
        }
    } catch (err) {
        addToast(err.response?.data?.message || 'Gagal mengambil data produk', 'danger')
        console.error(err.response || err)
    }
}

function onFileChange(file) {
    selectedFile.value = file
    if (file) {
        uploadedPath.value = null
        if (errors.value.images) {
            delete errors.value.images
        }
    }
}

async function handleRemoveImage() {
    if (uploadedPath.value) {
        isRemovingImage.value = true
        try {
            const filename = uploadedPath.value.split('/').pop()
            const res = await axios.delete(
                `${import.meta.env.VITE_APP_API_URL}/products/remove-image`,
                { params: { filename } }
            )
            selectedFile.value = null
            uploadedPath.value = null
            addToast(res.data.message || 'Gambar produk berhasil dihapus', 'success')
        } catch (err) {
            addToast(err.response?.data?.message || 'Gagal menghapus gambar produk', 'danger')
            console.error(err.response || err)
        } finally {
            isRemovingImage.value = false
        }
        return
    }

    if (existingImagePath.value) {
        isRemovingImage.value = true
        try {
            const res = await axios.delete(
                `${import.meta.env.VITE_APP_API_URL}/products/remove-image`,
                { params: { id: route.params.id } }
            )
            existingImagePath.value = null
            selectedFile.value = null
            addToast(res.data.message || 'Gambar produk berhasil dihapus', 'success')
        } catch (err) {
            addToast(err.response?.data?.message || 'Gagal menghapus gambar produk', 'danger')
            console.error(err.response || err)
        } finally {
            isRemovingImage.value = false
        }
        return
    }

    selectedFile.value = null
}

async function uploadImage() {
    if (uploadedPath.value) return uploadedPath.value
    if (!selectedFile.value) return null

    const formData = new FormData()
    formData.append('image', selectedFile.value)

    const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/products/upload-image`, formData)
    uploadedPath.value = res.data.data?.path || null
    return uploadedPath.value
}

async function submit() {
    errors.value = {}

    try {
        let finalImagePath = existingImagePath.value

        if (selectedFile.value || uploadedPath.value) {
            finalImagePath = await uploadImage()
        }

        const payload = {
            name: name.value,
            price: price.value ? Number(price.value) : null,
            unit: unit.value,
            category: category.value,
            images: finalImagePath,
            notes: notes.value || null,
        }

        const res = await axios.put(`${import.meta.env.VITE_APP_API_URL}/products/${route.params.id}`, payload)
        addToast(res.data.message || 'Produk berhasil diperbarui', 'success')
        router.push({ name: 'products-view' })
    } catch (err) {
        if (err.response?.status === 400) {
            errors.value = err.response.data.errors || {}
        }
        addToast(err.response?.data?.message || 'Gagal memperbarui produk', 'danger')
        console.error(err.response || err)
    }
}

onMounted(async () => {
    await fetchData()
})
</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Edit Produk</h1>
                <p class="page-description">Edit produk penjualan</p>
            </div>
        </section>
        <section class="page-body">
            <form action="#" method="post" @submit.prevent="submit">
                <section class="form-body">
                    <div class="col">
                        <SelectInput label="Kategori Produk" v-model="category" :required="true"
                            placeholder="Pilih Kategori" :options="categories" :error="errors.category" />
                        <SelectInput label="Satuan Produk" v-model="unit" :required="true" placeholder="Pilih Satuan"
                            :options="units" :error="errors.unit" />
                        <InputText label="Nama Produk" v-model="name" :required="true" placeholder="Nama produk"
                            type="text" :error="errors.name" />
                    </div>
                    <div class="col">
                        <InputText label="Harga Produk" v-model="price" :required="true" placeholder="Harga produk"
                            type="number" :error="errors.price" />

                        <InputFile :modelValue="selectedFile" @update:modelValue="onFileChange"
                            :initialPreview="resolveImageUrl(existingImagePath)" label="Upload Gambar Produk"
                            inputId="images" :required="false" :disabled="isRemovingImage" :error="errors.images"
                            @remove="handleRemoveImage" />

                        <InputText label="Catatan Produk" v-model="notes" :required="false" placeholder="Catatan produk"
                            type="textarea" :error="errors.notes" />
                    </div>
                </section>
                <section class="form-footer">
                    <div class="btn-group">
                        <Button type="submit" variant="primary-solid">Simpan
                        </Button>
                        <Button type="button" variant="border-primary"
                            @click="router.push({ name: 'products-view' })">Batalkan</Button>
                    </div>
                </section>
            </form>
        </section>
    </div>
</template>

<style scoped>
.form-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
}

.col .field {
    margin-bottom: 20px;
}

@media (max-width: 991.98px) {
    .form-body {
        grid-template-columns: 1fr;
    }
}
</style>