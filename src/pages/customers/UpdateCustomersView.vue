<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputFile from '@/components/InputFile.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { useToast } from '@/composables/useToast.js';

const route = useRoute();
const { addToast } = useToast();

const form = reactive({
    name: '',
    phoneNumber: '',
    studyProgram: '',
    cohortYear: '',
    photo: null,
    notes: '',
});

const prodiOptions = [
    'Sistem Informasi',
    'Informasi Teknologi',
    'Informatika',
    'Bisnis Digital',
    'Sains Data',
    'Rekayasa Perangkat Lunak',
    'Teknik Komputer',
    'Teknik Elektro',
];

const existingPhotoPath = ref(null);
const uploadedPhotoPath = ref(null);
const isRemovingPhoto = ref(false);
const isSubmitting = ref(false);
const errors = ref({});

function resolveImageUrl(path) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${path}`;
}

async function fetchData() {
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/customers/${route.params.id}`);
        const data = response.data.data?.items || response.data.data;

        form.name = data.name || '';
        form.phoneNumber = data.phoneNumber || '';
        form.studyProgram = data.studyProgram || '';
        form.cohortYear = data.cohortYear || '';
        form.notes = data.notes || '';
        existingPhotoPath.value = data.photo || null;
        form.photo = null;
        uploadedPhotoPath.value = null;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil detail pelanggan', 'danger');
        console.error('Gagal mengambil detail pelanggan:', error);
    }
}

async function handleRemovePhoto() {
    if (uploadedPhotoPath.value) {
        isRemovingPhoto.value = true;
        try {
            const filename = uploadedPhotoPath.value.split('/').pop();
            const res = await axios.delete(`${import.meta.env.VITE_APP_API_URL}/customers/remove-image`, {
                params: { filename },
            });
            form.photo = null;
            uploadedPhotoPath.value = null;
            addToast(res.data.message || 'Foto pelanggan berhasil dihapus', 'success');
        } catch (error) {
            addToast(error.response?.data?.message || 'Gagal menghapus foto pelanggan', 'danger');
        } finally {
            isRemovingPhoto.value = false;
        }
        return;
    }

    if (existingPhotoPath.value && !form.photo) {
        isRemovingPhoto.value = true;
        try {
            const res = await axios.delete(`${import.meta.env.VITE_APP_API_URL}/customers/remove-image`, {
                params: { id: route.params.id },
            });
            existingPhotoPath.value = null;
            form.photo = null;
            addToast(res.data.message || 'Foto pelanggan berhasil dihapus', 'success');
        } catch (error) {
            addToast(error.response?.data?.message || 'Gagal menghapus foto pelanggan', 'danger');
        } finally {
            isRemovingPhoto.value = false;
        }
        return;
    }

    form.photo = null;
}

async function uploadPhoto() {
    if (uploadedPhotoPath.value) return uploadedPhotoPath.value;
    if (!form.photo) return existingPhotoPath.value;

    const formData = new FormData();
    formData.append('image', form.photo);
    const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/customers/upload-image`, formData);
    uploadedPhotoPath.value = res.data.data?.path || res.data.data?.items?.path || null;
    return uploadedPhotoPath.value;
}

async function submitForm() {
    errors.value = {};
    isSubmitting.value = true;

    try {
        const finalPhotoPath = await uploadPhoto();

        const payload = {
            name: form.name.trim(),
            phoneNumber: form.phoneNumber.trim(),
            studyProgram: form.studyProgram || '',
            cohortYear: form.cohortYear.trim() || '',
            photo: finalPhotoPath || undefined,
            notes: form.notes.trim() || '',
        };

        const response = await axios.put(`${import.meta.env.VITE_APP_API_URL}/customers/${route.params.id}`, payload);
        addToast(response.data.message || 'Perubahan pelanggan berhasil disimpan', 'success');
        router.push({ name: 'customers-view' });
    } catch (error) {
        if (error.response?.status === 400) {
            errors.value = error.response.data.errors || {};
        }
        addToast(error.response?.data?.message || 'Gagal memperbarui pelanggan', 'danger');
        console.error('Gagal memperbarui pelanggan:', error);
    } finally {
        isSubmitting.value = false;
    }
}

function cancel() {
    router.push({ name: 'customers-view' });
}

onMounted(fetchData);
</script>

<template>
    <div class="page">
        <section class="button-back">
            <BackLink label="Lihat semua pelanggan" routeName="customers-view" variant="primary" />
        </section>

        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Edit Pelanggan</h1>
                <p class="page-description">Edit data pelanggan</p>
            </div>
        </section>

        <section class="data">
            <form class="form" @submit.prevent="submitForm">
                <div class="form-top">
                    <div class="column-left">
                        <InputText
                            v-model="form.name"
                            label="Nama Pelanggan"
                            placeholder="Nama pelanggan"
                            :required="true"
                            :error="errors.name"
                        />

                        <InputText
                            v-model="form.phoneNumber"
                            label="Nomor Telepon Pelanggan"
                            placeholder="Nomor telepon pelanggan"
                            :required="true"
                            :error="errors.phoneNumber"
                        />

                        <SelectInput
                            v-model="form.studyProgram"
                            label="Program Studi Pelanggan"
                            placeholder="Pilih Program Studi"
                            :options="prodiOptions"
                            :error="errors.studyProgram"
                        />

                        <InputText
                            v-model="form.cohortYear"
                            label="Tahun Angkatan Pelanggan"
                            placeholder="Tahun angkatan pelanggan"
                            :error="errors.cohortYear"
                        />
                    </div>

                    <div class="column-right">
                        <InputFile
                            v-model="form.photo"
                            label="Foto Pelanggan"
                            placeholder="Upload foto pelanggan (Max 2MB)"
                            accept="image/png, image/jpeg, image/webp"
                            :initial-preview="resolveImageUrl(existingPhotoPath)"
                            :disabled="isRemovingPhoto || isSubmitting"
                            :error="errors.photo"
                            @remove="handleRemovePhoto"
                        />

                        <InputText
                            v-model="form.notes"
                            label="Catatan"
                            placeholder="Catatan"
                            type="textarea"
                            :error="errors.notes"
                        />
                    </div>
                </div>

                <div class="btn-group">
                    <Button type="submit" variant="primary-solid" :disabled="isSubmitting">
                        {{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
                    </Button>
                    <Button type="button" variant="border-primary" :disabled="isSubmitting" @click="cancel">
                        Batalkan
                    </Button>
                </div>
            </form>
        </section>
    </div>
</template>

<style scoped>
.button-back {
    height: 35px;
    align-content: center;
}

.form {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 20px;
    background: #fff;
    border: 1px solid #e6e6e6;
    border-radius: 12px;
    font-family: 'Poppins', sans-serif;
}

.form-top {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
}

.column-left,
.column-right {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

@media (max-width: 991.98px) {
    .form-top {
        grid-template-columns: 1fr;
    }
}
</style>