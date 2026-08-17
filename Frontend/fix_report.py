import re

with open("src/features/doctor/pages/ReportDetails.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add showPdf state if not present
if "const [showPdf, setShowPdf] = useState(false);" not in content:
    content = re.sub(r'const \[loading, setLoading\] = useState\(true\);', r'const [loading, setLoading] = useState(true);\n  const [showPdf, setShowPdf] = useState(false);', content)

# 2. Add handleViewPDF handler if not present
if "const handleViewPDF" not in content:
    handler = """
  const handleViewPDF = () => {
    if (item.pdfUrl) {
      setShowPdf(!showPdf);
    } else {
      Swal.fire({
        title: 'PDF Not Found',
        text: 'The PDF report is not available for this test yet.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
    }
  };
"""
    # Insert right before useEffect
    content = content.replace("useEffect(() => {", handler + "\n  useEffect(() => {", 1)

# 3. Remove old handlers: handleSignOff, handleDownloadPDF, handleShare
content = re.sub(r'const handleSignOff = \(\) => \{[\s\S]*?\}\);\n  \};\n', '', content)
content = re.sub(r'const handleDownloadPDF = \(\) => \{[\s\S]*?\}\n  \};\n', '', content)
content = re.sub(r'const handleShare = \(\) => \{[\s\S]*?\}\n  \};\n', '', content)

# 4. Remove signedOff state
content = re.sub(r'const \[signedOff, setSignedOff\] = useState\(false\);\n?', '', content)

with open("src/features/doctor/pages/ReportDetails.jsx", "w", encoding="utf-8") as f:
    f.write(content)
