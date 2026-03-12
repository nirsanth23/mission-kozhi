import React from "react";

const formatLabel = (slug) =>
  slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const PlaceholderPage = ({ title }) => {
  return (
    <section className="rounded-2xl border border-[#dbe3ea] bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="mt-2 text-sm text-gray-600">
        This module is reserved. Your teammate can plug in the final implementation here.
      </p>
    </section>
  );
};

export const titleFromPath = (path) => {
  const segment = path.split("/").filter(Boolean).pop() || "dashboard";
  return formatLabel(segment);
};

export default PlaceholderPage;
