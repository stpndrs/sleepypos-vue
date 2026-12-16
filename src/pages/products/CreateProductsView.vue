<script setup>
import Button from '@/components/Button.vue'
import InputFile from '@/components/InputFile.vue'
import InputText from '@/components/InputText.vue'
import SelectInput from '@/components/SelectInput.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const { addToast } = useToast()
const router = useRouter()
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
const uploadedPath = ref(null)

function onFileChange(file) {
    selectedFile.value = file
    if (file) {
        uploadedPath.value = null
        if (errors.value.images) {
            delete errors.value.images
        }
    }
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

async function handleRemoveImage() {
    if (uploadedPath.value) {
        isRemovingImage.value = true
        try {
            const filename = uploadedPath.value.split('/').pop()
            const res = await axios.delete(
                `${import.meta.env.VITE_APP_API_URL}/products/remove-image`,
                { params: { filename } }
            )
            addToast(res.data.message || 'Gambar produk berhasil dihapus', 'success')
        } catch (err) {
            addToast(err.response?.data?.message || 'Gagal menghapus gambar dari server', 'danger')
            console.error(err.response || err)
        } finally {
            isRemovingImage.value = false
        }
    }

    selectedFile.value = null
    uploadedPath.value = null
}

const submit = async () => {
    errors.value = {}
    try {
        const uploadedImagePath = await uploadImage()

        const payload = {
            name: name.value,
            price: price.value ? Number(price.value) : null,
            unit: unit.value,
            category: category.value,
            images: uploadedImagePath,
            notes: notes.value || null,
        }

        const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/products`, payload)
        addToast(res.data.message || 'Produk berhasil disimpan', 'success')
        router.push({ name: 'products-view' })
    } catch (err) {
        if (err.response?.status === 400) {
            errors.value = err.response.data.errors || {}
        }
        addToast(err.response?.data?.message || 'Gagal menyimpan produk', 'danger')
        console.error(err.response || err)
    }
}
</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Tambah Produk</h1>
                <p class="page-description">Tambah produk penjualan</p>
            </div>
        </section>
        <section class="page-body">
            <form action="#" method="post" @submit.prevent="submit">
                <section class="form-body">
                    <div class="col">
                        <SelectInput label="Kategori Produk" v-model="category" :error="errors.category"
                            :required="true" placeholder="Pilih Kategori" :options="categories" />
                        <SelectInput label="Satuan Produk" v-model="unit" :required="true" :error="errors.unit"
                            placeholder="Pilih Satuan" :options="units" />
                        <InputText label="Nama Produk" :required="true" :error="errors.name" v-model="name"
                            placeholder="Nama produk" type="text" />
                    </div>
                    <div class="col">
                        <InputText label="Harga Produk" :required="true" :error="errors.price"
                            placeholder="Harga produk" type="number" v-model="price" />

                        <InputFile :modelValue="selectedFile" @update:modelValue="onFileChange"
                            label="Upload Gambar Produk" inputId="images" :required="false" :disabled="isRemovingImage"
                            :error="errors.images" @remove="handleRemoveImage" />

                        <InputText label="Catatan Produk" :required="false" :error="errors.notes"
                            placeholder="Catatan produk" type="textarea" v-model="notes" />
                    </div>
                </section>
                <section class="form-footer">
                    <div class="btn-group">
                        <Button type="submit" variant="primary-solid">
                            Simpan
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