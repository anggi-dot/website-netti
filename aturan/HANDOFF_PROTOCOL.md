# HANDOFF PROTOCOL — website_netti

> Tujuan: serah terima antar-agen/perorangan tanpa kehilangan konteks. Diperbarui: 2026-12-16.

## Kapan dipakai
Setelah menyelesaikan tugas, sebelum lanjut ke tugas besar berikutnya, atau saat pekerjaan belum selesai (handoff sebagian).

## Isi wajib
1. **Ringkasan** — apa yang diminta & apa yang selesai.
2. **Status repo** — branch, commit terakhir, `git status --short`.
3. **File tersentuh** — dibuat/diubah/dihapus, masing-masing alasannya.
4. **Verifikasi** — perintah yang dijalankan & hasilnya (lulus/gagal + error kunci). Jangan klaim lulus tanpa bukti.
5. **Temuan/utang teknis** — bug, test gagal, drift dokumen, risiko keamanan.
6. **Keputusan** — yang sudah diambil & yang masih terbuka.
7. **Langkah berikutnya** — terurut prioritas, spesifik.
8. **Catatan lingkungan** — variabel/secret yang kurang (tanpa nilai), layanan yang perlu aktif.

## Template
```markdown
## Handoff — <tanggal> — <topik>

### Ringkasan
...

### Status repo
- branch: ... | commit: ... | git status: ...

### File
- dibuat: ...
- diubah: ...
- dihapus: ... (alasan)

### Verifikasi
- <perintah> → <hasil>

### Temuan / risiko
- ...

### Keputusan & hal terbuka
- ...

### Langkah berikutnya
1. ...

### Catatan lingkungan
- ...
```

## Aturan
- Handoff **tidak menggantikan** entri di `../log/PERUBAHAN.md`; keduanya wajib.
- Jangan pernah menulis nilai rahasia di handoff.
- Sertakan link/path relatif agar mudah ditindaklanjuti.
- Jika handoff sebagian, sebutkan tepat bagian mana yang belum diverifikasi.
