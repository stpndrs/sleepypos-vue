<script setup>
import Button from '@/components/Button.vue'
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
const price = ref('')
const images = ref(null)
const notes = ref('')

// State untuk Upload Gambar Produk
const isUploadingImage = ref(false)
const imagePreview = ref(null)
const uploadedImage = ref({
    filename: null,
    path: null
})

async function handleFileChange(event) {
    const file = event.target.files[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
        addToast('Ukuran file maksimal 2MB!', 'danger')
        event.target.value = ''
        return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        addToast('Format gambar harus JPG, PNG, atau WEBP!', 'danger')
        event.target.value = ''
        return
    }

    const formData = new FormData()
    formData.append('image', file)

    isUploadingImage.value = true
    try {
        const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/products/upload-image`, formData)
        const data = res.data.data

        uploadedImage.value = {
            filename: data.filename,
            path: data.path
        }
        images.value = data.path
        imagePreview.value = URL.createObjectURL(file)

        if (errors.value.images) {
            delete errors.value.images
        }
        addToast(res.data.message || 'Gambar produk berhasil diunggah', 'success')
    } catch (err) {
        event.target.value = ''
        addToast(err.response?.data?.message || 'Gagal mengunggah gambar produk', 'danger')
        console.error(err)
    } finally {
        isUploadingImage.value = false
    }
}

function removeImage() {
    uploadedImage.value = { filename: null, path: null }
    images.value = null
    if (imagePreview.value && imagePreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview.value)
    }
    imagePreview.value = null
}

const submit = async () => {
    errors.value = {}

    const payload = {
        name: name.value,
        price: Number(price.value),
        unit: unit.value,
        category: category.value,
        images: uploadedImage.value.path,
        notes: notes.value || null,
    }

    await axios.post(`${import.meta.env.VITE_APP_API_URL}/products`, payload)
        .then((a) => {
            addToast(a.data.message, 'success')
            router.push({ name: 'products-view' })
        })
        .catch(e => {
            if (e.response?.status === 400) {
                errors.value = e.response.data.errors || {}
            }
            addToast(e.response?.data?.message || 'Gagal menyimpan produk', 'danger')
            console.error(e.response)
        })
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

                        <div class="upload-field">
                            <label class="upload-label">Upload Gambar Produk</label>

                            <div v-if="!imagePreview" class="file-dropzone" :class="{ 'has-error': errors.images }">
                                <input type="file" accept="image/png, image/jpeg, image/webp"
                                    :disabled="isUploadingImage" @change="handleFileChange" />
                                <span v-if="isUploadingImage"><i class="bi bi-arrow-repeat"></i> Mengunggah...</span>
                                <span v-else><i class="bi bi-cloud-arrow-up"></i> Pilih Gambar (Max 2MB)</span>
                            </div>

                            <div v-else class="image-preview-box">
                                <img :src="imagePreview" alt="Preview Gambar Produk" />
                                <button type="button" class="btn-remove-image" @click="removeImage">
                                    <i class="bi bi-trash"></i> Hapus
                                </button>
                            </div>

                            <p v-if="errors.images" class="error-text">
                                {{ Array.isArray(errors.images) ? errors.images[0] : errors.images }}
                            </p>
                        </div>

                        <InputText label="Catatan Produk" :required="false" :error="errors.notes"
                            placeholder="Catatan produk" type="textarea" v-model="notes" />
                    </div>
                </section>
                <section class="form-footer">
                    <div class="btn-group">
                        <Button type="submit" variant="primary-solid" :disabled="isUploadingImage">Simpan</Button>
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
    gap: 15px;
}

.upload-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 16px;
}

.upload-label {
    font-size: 14px;
    font-weight: 500;
    color: #333;
}

.file-dropzone {
    position: relative;
    border: 1.5px dashed #ccc;
    border-radius: 8px;
    padding: 16px;
    text-align: center;
    font-size: 13px;
    color: #666;
    cursor: pointer;
    background-color: #fafafa;
    transition: border-color 0.2s;
}

.file-dropzone.has-error {
    border-color: #dc2626;
    background-color: #fef2f2;
}

.file-dropzone:hover {
    border-color: var(--primary, #ff5700);
}

.file-dropzone input[type="file"] {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
    width: 100%;
    height: 100%;
}

.image-preview-box {
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    background: #f9f9f9;
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}

.image-preview-box img {
    max-width: 100%;
    max-height: 150px;
    object-fit: contain;
    border-radius: 6px;
}

.btn-remove-image {
    background: #fee2e2;
    color: #dc2626;
    border: none;
    padding: 5px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
}

.error-text {
    color: #dc2626;
    font-size: 12px;
    margin: 0;
}

@media (max-width: 991.98px) {
    .form-body {
        grid-template-columns: 1fr;
    }
}
</style>