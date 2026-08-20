package com.hms.Backend.admin.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/uploads")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
public class UploadController {

  @Value("${app.upload.dir:${upload.dir:uploads}}")
  private String uploadDir;

  @Value("${server.port:8080}")
  private String serverPort;

  // ── Magic-byte signatures for the four allowed file types ──────────────────
  private static final byte[] MAGIC_JPEG = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF };
  private static final byte[] MAGIC_PNG = { (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
  private static final byte[] MAGIC_PDF = { 0x25, 0x50, 0x44, 0x46 }; // %PDF

  /**
   * Reads the first 8 bytes of the file and returns the validated extension
   * (.jpg, .png, .pdf), or null if the signature is not recognised / not allowed.
   */
  private String detectAllowedExtension(MultipartFile file) throws IOException {
    byte[] header = new byte[8];
    try (InputStream is = file.getInputStream()) {
      int read = is.read(header, 0, header.length);
      if (read < 3)
        return null; // too small to be a real file
    }

    // JPEG: FF D8 FF
    if (startsWith(header, MAGIC_JPEG))
      return ".jpg";

    // PNG: 89 50 4E 47 0D 0A 1A 0A (all 8 bytes)
    if (header.length >= 8 && startsWith(header, MAGIC_PNG))
      return ".png";

    // PDF: %PDF
    if (startsWith(header, MAGIC_PDF))
      return ".pdf";

    return null; // unknown / disallowed type
  }

  /** Returns true if {@code data} starts with every byte in {@code prefix}. */
  private static boolean startsWith(byte[] data, byte[] prefix) {
    if (data.length < prefix.length)
      return false;
    for (int i = 0; i < prefix.length; i++) {
      if (data[i] != prefix[i])
        return false;
    }
    return true;
  }

  @PostMapping
  public ResponseEntity<?> uploadFile(
      @RequestParam("file") MultipartFile file,
      @RequestParam("type") String type // "profile" or "license" or "nic"
  ) {
    try {
      if (file.isEmpty()) {
        Map<String, String> error = new HashMap<>();
        error.put("error", "No file provided");
        return ResponseEntity.badRequest().body(error);
      }

      // ── Magic-byte validation (ignores client Content-Type and filename) ───
      String extension = detectAllowedExtension(file);
      if (extension == null) {
        Map<String, String> error = new HashMap<>();
        error.put("error", "Only JPEG, PNG, and PDF files are allowed");
        return ResponseEntity.badRequest().body(error);
      }

      // ── Determine subdirectory based on type ──────────────────────────────
      String subDir = switch (type) {
        case "profile" -> "profiles";
        case "license" -> "licenses";
        case "nic" -> "nic";
        case "ambulance" -> "ambulances";
        case "driverLicense" -> "driver_licenses";
        default -> "misc";
      };

      // ── Build target directory ────────────────────────────────────────────
      Path targetDir = Paths.get(uploadDir + File.separator + subDir);
      Files.createDirectories(targetDir);

      // ── UUID-based filename — extension comes from validated type only ─────
      String uniqueFileName = UUID.randomUUID().toString() + extension;
      Path targetPath = targetDir.resolve(uniqueFileName);
      Files.write(targetPath, file.getBytes());

      // ── Build the accessible URL ──────────────────────────────────────────
      String fileUrl = "/uploads/" + subDir + "/" + uniqueFileName;

      Map<String, String> response = new HashMap<>();
      response.put("url", fileUrl);
      response.put("filename", uniqueFileName);
      return ResponseEntity.ok(response);

    } catch (IOException e) {
      Map<String, String> error = new HashMap<>();
      error.put("error", "Failed to upload file: " + e.getMessage());
      return ResponseEntity.internalServerError().body(error);
    }
  }
}
