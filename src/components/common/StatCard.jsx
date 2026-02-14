export default function StatCard({ title, value, onClick }) {
  return (
    <div onClick={onClick}
    className="bg-[#F3F5FB] rounded-[28px] px-10 py-8">
      <div className="text-[15px] text-gray-700 font-semibold text-center">
        {title}
      </div>
      <div className="text-[56px] leading-none font-extrabold text-center mt-4">
        {value}
      </div>
    </div>
  );
}
