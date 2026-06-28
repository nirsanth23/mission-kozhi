package com.hms.Backend.admin.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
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

  @Value("${upload.dir}")
  private String uploadDir;

  @Value("${server.port:8080}")
  private String serverPort;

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

      // Validate file type
      String originalFilename = file.getOriginalFilename();
      String contentType = file.getContentType();
      boolean isImage = contentType != null && contentType.startsWith("image/");
      boolean isPdf = contentType != null && contentType.equals("application/pdf");

      if (!isImage && !isPdf) {
        Map<String, String> error = new HashMap<>();
        error.put("error", "Only image and PDF files are allowed");
        return ResponseEntity.badRequest().body(error);
      }

      // Determine subdirectory based on type
      String subDir = switch (type) {
        case "profile" -> "profiles";
        case "license" -> "licenses";
        case "nic" -> "nic";
        case "ambulance" -> "ambulances";
        case "driverLicense" -> "driver_licenses";
        default -> "misc";
      };

      // Build the target directory path
      String targetDirPath = uploadDir + File.separator + subDir;
      Path targetDir = Paths.get(targetDirPath);
      Files.createDirectories(targetDir);

      // Generate a unique filename to avoid collisions
      String extension = "";
      if (originalFilename != null && originalFilename.contains(".")) {
        extension = originalFilename.substring(originalFilename.lastIndexOf("."));
      }
      String uniqueFileName = UUID.randomUUID().toString() + extension;

      // Save the file
      Path targetPath = targetDir.resolve(uniqueFileName);
      Files.write(targetPath, file.getBytes());

      // Build the accessible URL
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
