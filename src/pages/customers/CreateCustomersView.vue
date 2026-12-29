<script setup>
import { reactive, ref } from 'vue';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputFile from '@/components/InputFile.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { useToast } from '@/composables/useToast.js';

const { addToast } = useToast();

const form = reactive({
    name: '',
    phoneNumber: '',
    studyProgram: '',
    cohortYear: '',
    photo: null,
    photoPath: null,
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

const errors = ref({});
const isSubmitting = ref(false);

async function uploadPhoto() {
    if (form.photoPath) return form.photoPath;
    if (!form.photo) return null;

    const formData = new FormData();
    formData.append('image', form.photo);
    const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/customers/upload-image`, formData);
    form.photoPath = res.data.data?.path || res.data.data?.items?.path || null;
    return form.photoPath;
}

function handleRemovePhoto() {
    form.photo = null;
    form.photoPath = null;
}

async function submitForm() {
    errors.value = {};
    isSubmitting.value = true;

    try {
        const photo = await uploadPhoto();

        const payload = {
            name: form.name.trim(),
            phoneNumber: form.phoneNumber.trim(),
            studyProgram: form.studyProgram || undefined,
            cohortYear: form.cohortYear.trim() || undefined,
            photo: photo || undefined,
            notes: form.notes.trim() || undefined,
        };

        const response = await axios.post(`${import.meta.env.VITE_APP_API_URL}/customers`, payload);
        addToast(response.data.message || 'Pelanggan berhasil ditambah', 'success');
        router.push({ name: 'customers-view' });
    } catch (error) {
        if (error.response?.status === 400) {
            errors.value = error.response.data.errors || {};
        }
        addToast(error.response?.data?.message || 'Gagal menambah pelanggan', 'danger');
        console.error('Gagal menambah pelanggan:', error);
    } finally {
        isSubmitting.value = false;
    }
}

function cancel() {
    router.push({ name: 'customers-view' });
}
</script>

<template>
    <div class="page">
        <section class="button-back">
            <BackLink label="Lihat semua pelanggan" routeName="customers-view" variant="primary" />
        </section>

        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Tambah Pelanggan</h1>
                <p class="page-description">Tambah data pelanggan baru</p>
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
                            :disabled="isSubmitting"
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
                        {{ isSubmitting ? 'Menyimpan...' : 'Simpan' }}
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