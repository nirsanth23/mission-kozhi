with open("src/features/doctor/pages/ReportDetails.jsx", "r", encoding="utf-8") as f:
    content = f.read()

handleShareCode = """  const handleShare = () => {
    Swal.fire({
      title: 'Share Report',
      text: 'Secure sharing link has been copied to your clipboard.',
      icon: 'success',
      confirmButtonColor: '#061E8A'
    });
  };"""

content = content.replace(handleShareCode, "")

with open("src/features/doctor/pages/ReportDetails.jsx", "w", encoding="utf-8") as f:
    f.write(content)
