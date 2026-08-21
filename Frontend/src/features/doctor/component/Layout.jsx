import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import useStaffInactivityTimer from '../../../hooks/useStaffInactivityTimer';
import { ChevronLeft, ChevronDown, Accessibility, FolderHeart, Bell, Settings, LogOut } from 'lucide-react';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { formatDoctorDisplayName } from '../utils/doctorName';
import { getIncomingReferrals, markReferralSeen } from '../api/doctorReferralsApi';
import healingNestLogo from '../../../assets/healing_nest_logo.png';
import { useHospitalLogo } from '../../../hooks/useHospitalLogo';
import Swal from '../utils/DoctorSwal';

// The overarching layout template that provides the navigation sidebar and top menu.

const RealTimeClock = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timerId = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timerId);
  }, []);

  return (
    <div className="flex flex-col items-start justify-center bg-[#061E8A] text-white px-4 py-1.5 rounded-xl shadow-md shrink-0 min-w-[150px]">
      <span className="text-[11px] text-blue-100 font-semibold uppercase tracking-wider">
        {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
      </span>
      <span className="text-[14px] font-bold">
        {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
    </div>
  );
};


const DashboardIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="20 8.75 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M30 14.75V8.75H38V14.75H30ZM20 18.75V8.75H28V18.75H20ZM30 26.75V16.75H38V26.75H30ZM20 26.75V20.75H28V26.75H20ZM22 16.75H26V10.75H22V16.75ZM32 24.75H36V18.75H32V24.75ZM32 12.75H36V10.75H32V12.75ZM22 24.75H26V22.75H22V24.75Z"
      fill="currentColor"
    />
  </svg>
);

const CalendarIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="28 64 18 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M30 84C29.45 84 28.9792 83.8042 28.5875 83.4125C28.1958 83.0208 28 82.55 28 82V68C28 67.45 28.1958 66.9792 28.5875 66.5875C28.9792 66.1958 29.45 66 30 66H31V64H33V66H41V64H43V66H44C44.55 66 45.0208 66.1958 45.4125 66.5875C45.8042 66.9792 46 67.45 46 68V82C46 82.55 45.8042 83.0208 45.4125 83.4125C45.0208 83.8042 44.55 84 44 84H30ZM30 82H44V72H30V82ZM30 70H44V68H30V70ZM30 70V68V70ZM37 76C36.7167 76 36.4792 75.9042 36.2875 75.7125C36.0958 75.5208 36 75.2833 36 75C36 74.7167 36.0958 74.4792 36.2875 74.2875C36.4792 74.0958 36.7167 74 37 74C37.2833 74 37.5208 74.0958 37.7125 74.2875C37.9042 74.4792 38 74.7167 38 75C38 75.2833 37.9042 75.5208 37.7125 75.7125C37.5208 75.9042 37.2833 76 37 76ZM33 76C32.7167 76 32.4792 75.9042 32.2875 75.7125C32.0958 75.5208 32 75.2833 32 75C32 74.7167 32.0958 74.4792 32.2875 74.2875C32.4792 74.0958 32.7167 74 33 74C33.2833 74 33.5208 74.0958 33.7125 74.2875C33.9042 74.4792 34 74.7167 34 75C34 75.2833 33.9042 75.5208 33.7125 75.7125C33.5208 75.9042 33.2833 76 33 76ZM41 76C40.7167 76 40.4792 75.9042 40.2875 75.7125C40.0958 75.5208 40 75.2833 40 75C40 74.7167 40.0958 74.4792 40.2875 74.2875C40.4792 74.0958 40.7167 74 41 74C41.2833 74 41.5208 74.0958 41.7125 74.2875C41.9042 74.4792 42 74.7167 42 75C42 75.2833 41.9042 75.5208 41.7125 75.7125C41.5208 75.9042 41.2833 76 41 76ZM37 80C36.7167 80 36.4792 79.9042 36.2875 79.7125C36.0958 79.5208 36 79.2833 36 79C36 78.7167 36.0958 78.4792 36.2875 78.2875C36.4792 78.0958 36.7167 78 37 78C37.2833 78 37.5208 78.0958 37.7125 78.2875C37.9042 78.4792 38 78.7167 38 79C38 79.2833 37.9042 79.5208 37.7125 79.7125C37.5208 79.9042 37.2833 80 37 80ZM33 80C32.7167 80 32.4792 79.9042 32.2875 79.7125C32.0958 79.5208 32 79.2833 32 79C32 78.7167 32.0958 78.4792 32.2875 78.2875C32.4792 78.0958 32.7167 78 33 78C33.2833 78 33.5208 78.0958 33.7125 78.2875C33.9042 78.4792 34 78.7167 34 79C34 79.2833 33.9042 79.5208 33.7125 79.7125C33.5208 79.9042 33.2833 80 33 80ZM41 80C40.7167 80 40.4792 79.9042 40.2875 79.7125C40.0958 79.5208 40 79.2833 40 79C40 78.7167 40.0958 78.4792 40.2875 78.2875C40.4792 78.0958 40.7167 78 41 78C41.2833 78 41.5208 78.0958 41.7125 78.2875C41.9042 78.4792 42 78.7167 42 79C42 79.2833 41.9042 79.5208 41.7125 79.7125C41.5208 79.9042 41.2833 80 41 80Z"
      fill="currentColor"
    />
  </svg>
);

const RosterIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="31 112 19 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M41.875 121.125C41.2917 120.542 41 119.833 41 119C41 118.167 41.2917 117.458 41.875 116.875C42.4583 116.292 43.1667 116 44 116C44.8333 116 45.5417 116.292 46.125 116.875C46.7083 117.458 47 118.167 47 119C47 119.833 46.7083 120.542 46.125 121.125C45.5417 121.708 44.8333 122 44 122C43.1667 122 42.4583 121.708 41.875 121.125ZM38 128V126.1C38 125.75 38.0833 125.417 38.25 125.1C38.4167 124.783 38.65 124.533 38.95 124.35C39.7 123.9 40.496 123.563 41.338 123.338C42.18 123.113 43.0673 123.001 44 123C44.9327 122.999 45.8203 123.112 46.663 123.338C47.5057 123.564 48.3013 123.901 49.05 124.35C49.35 124.533 49.5833 124.783 49.75 125.1C49.9167 125.417 50 125.75 50 126.1V128H38ZM31 122V120H39V122H31ZM31 114V112H43V114H31ZM39.1 118H31V116H40C39.7667 116.283 39.5793 116.592 39.438 116.925C39.2967 117.258 39.184 117.617 39.1 118Z"
      fill="currentColor"
    />
  </svg>
);

const PatientsIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="28 156 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M37 171H39V167H43V165H39V161H37V165H33V167H37V171ZM38 176C36.6167 176 35.3167 175.737 34.1 175.212C32.8833 174.688 31.825 173.975 30.925 173.075C30.025 172.175 29.3125 171.117 28.7875 169.9C28.2625 168.683 28 167.383 28 166C28 164.617 28.2625 163.317 28.7875 162.1C29.3125 160.883 30.025 159.825 30.925 158.925C31.825 158.025 32.8833 157.312 34.1 156.788C35.3167 156.263 36.6167 156 38 156C39.3833 156 40.6833 156.263 41.9 156.788C43.1167 157.312 44.175 158.025 45.075 158.925C45.975 159.825 46.6875 160.883 47.2125 162.1C47.7375 163.317 48 164.617 48 166C48 167.383 47.7375 168.683 47.2125 169.9C46.6875 171.117 45.975 172.175 45.075 173.075C44.175 173.975 43.1167 174.688 41.9 175.212C40.6833 175.737 39.3833 176 38 176ZM38 174C40.2333 174 42.125 173.225 43.675 171.675C45.225 170.125 46 168.233 46 166C46 163.767 45.225 161.875 43.675 160.325C42.125 158.775 40.2333 158 38 158C35.7667 158 33.875 158.775 32.325 160.325C30.775 161.875 30 163.767 30 166C30 168.233 30.775 170.125 32.325 171.675C33.875 173.225 35.7667 174 38 174Z"
      fill="currentColor"
    />
  </svg>
);

const ReportsIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="30 202 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M32 222H48C49.1 222 50 221.1 50 220V208C50 206.9 49.1 206 48 206H45V204C45 202.9 44.1 202 43 202H37C35.9 202 35 202.9 35 204V206H32C30.9 206 30 206.9 30 208V220C30 221.1 30.9 222 32 222ZM44 215H41V218H39V215H36V213H39V210H41V213H44V215ZM37 204H43V206H37V204Z"
      fill="currentColor"
    />
  </svg>
);

const RxIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="31 249 18 22"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M37 253H35C34.4696 253 33.9609 253.211 33.5858 253.586C33.2107 253.961 33 254.47 33 255V267C33 267.53 33.2107 268.039 33.5858 268.414C33.9609 268.789 34.4696 269 35 269H45C45.5304 269 46.0391 268.789 46.4142 268.414C46.7893 268.039 47 267.53 47 267V255C47 254.47 46.7893 253.961 46.4142 253.586C46.0391 253.211 45.5304 253 45 253H43"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M38 262H42M40 260V264M37 253C37 252.47 37.2107 251.961 37.5858 251.586C37.9609 251.211 38.4696 251 39 251H41C41.5304 251 42.0391 251.211 42.4142 251.586C42.7893 251.961 43 252.47 43 253C43 253.53 42.7893 254.039 42.4142 254.414C42.0391 254.789 41.5304 255 41 255H39C38.4696 255 37.9609 254.789 37.5858 254.414C37.2107 254.039 37 253.53 37 253Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const OTIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="32 300 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M46 310H42V314H38V310H34V306H38V302H42V306H46"
      fill="currentColor"
    />
  </svg>
);

const BloodIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="29 345 13 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M39.2 352.35L35.5 347.25L31.8 352.35C31.3 353.05 31 353.95 31 354.85C31 357.25 33 359.25 35.5 359.25C38 359.25 40 357.25 40 354.85C40 353.95 39.7 353.05 39.2 352.35ZM38 355.25H36V357.25H35V355.25H33V354.25H35V352.25H36V354.25H38V355.25Z"
      fill="currentColor"
    />
  </svg>
);

const VideoIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M4 3C3.73478 3 3.48043 3.10536 3.29289 3.29289C3.10536 3.48043 3 3.73478 3 4V17C3 17.2652 3.10536 17.5196 3.29289 17.7071C3.48043 17.8946 3.73478 18 4 18H11.5V20H8V21H16V20H12.5V18H20C20.2652 18 20.5196 17.8946 20.7071 17.7071C20.8946 17.5196 21 17.2652 21 17V4C21 3.73478 20.8946 3.48043 20.7071 3.29289C20.5196 3.10536 20.2652 3 20 3H4ZM19.5 17V5H4.5V17H6V15.69C6 14.679 7.2035 13.379 8.61 12.827C8.614 13.034 8.6335 13.606 8.662 13.833C8.6925 14.078 8.7345 14.322 8.78 14.5225C8.79 14.5658 8.80033 14.6075 8.811 14.6475C8.62491 14.7611 8.48109 14.9325 8.40147 15.1355C8.32185 15.3385 8.31079 15.562 8.36998 15.7718C8.42917 15.9817 8.55537 16.1664 8.72932 16.2979C8.90328 16.4294 9.11545 16.5003 9.3335 16.5C9.58742 16.5 9.83182 16.4033 10.0171 16.2297C10.2024 16.0561 10.3147 15.8185 10.3313 15.5651C10.3478 15.3118 10.2673 15.0616 10.1062 14.8653C9.94503 14.6691 9.71526 14.5415 9.4635 14.5085C9.45129 14.4638 9.44012 14.4188 9.43 14.3735C9.39 14.199 9.352 13.978 9.3235 13.7505C9.2765 13.3735 9.253 12.979 9.2815 12.599C9.41017 12.5623 9.5385 12.5293 9.6665 12.5C9.796 12.4705 9.8835 12.695 9.9475 12.859C9.9675 12.909 9.9845 12.9535 10 12.983C10.6525 12.983 11.3265 12.987 12 12.9915C12.6735 12.9955 13.3475 13 14 13C14.019 12.9635 14.039 12.9115 14.061 12.8545C14.126 12.6845 14.208 12.4715 14.3335 12.5C14.5125 12.5407 14.6912 12.5888 14.8695 12.6445C14.8695 12.7735 14.871 12.9048 14.874 13.0385C14.8825 13.5225 14.891 14.027 14.772 14.5H14.3335C14.2716 14.5001 14.2109 14.5175 14.1582 14.55C14.1055 14.5826 14.0628 14.6292 14.035 14.6845L13.702 15.351C13.6795 15.3975 13.6675 15.4484 13.667 15.5V16.1665C13.667 16.351 13.816 16.5 14 16.5H14.6665V15.8335H14.3335V15.5785L14.5395 15.1665H15.4605L15.6665 15.5785V15.8335H15.3335V16.5H16C16.0438 16.5 16.0872 16.4914 16.1276 16.4746C16.1681 16.4579 16.2049 16.4333 16.2358 16.4023C16.2668 16.3714 16.2914 16.3346 16.3081 16.2941C16.3249 16.2537 16.3335 16.2103 16.3335 16.1665V15.5C16.333 15.4484 16.321 15.3975 16.2985 15.351L15.965 14.684C15.9371 14.6287 15.8944 14.5823 15.8417 14.5498C15.7891 14.5173 15.7284 14.5001 15.6665 14.5H15.455C15.561 13.97 15.568 13.437 15.5675 12.899C16.8965 13.461 18 14.722 18 15.69V17H19.5ZM9.3335 15.8385C9.37762 15.8382 9.42125 15.8293 9.4619 15.8121C9.50254 15.7949 9.53939 15.7699 9.57033 15.7384C9.60127 15.707 9.6257 15.6697 9.6422 15.6288C9.6587 15.5879 9.66696 15.5441 9.6665 15.5C9.66696 15.4559 9.6587 15.4121 9.6422 15.3712C9.6257 15.3303 9.60127 15.293 9.57033 15.2616C9.53939 15.2301 9.50254 15.2051 9.4619 15.1879C9.42125 15.1707 9.37762 15.1618 9.3335 15.1615C9.28934 15.1617 9.24565 15.1706 9.20495 15.1878C9.16425 15.2049 9.12734 15.2299 9.09634 15.2614C9.06535 15.2928 9.04088 15.3301 9.02435 15.3711C9.00781 15.412 8.99954 15.4558 9 15.5C9 15.6915 9.154 15.8385 9.3335 15.8385ZM12 4.5C12.1326 4.5 12.2598 4.44732 12.3536 4.35355C12.4473 4.25979 12.5 4.13261 12.5 4C12.5 3.86739 12.4473 3.74021 12.3536 3.64645C12.2598 3.55268 12.1326 3.5 12 3.5C11.8674 3.5 11.7402 3.55268 11.6464 3.64645C11.5527 3.74021 11.5 3.86739 11.5 4C11.5 4.13261 11.5527 4.25979 11.6464 4.35355C11.7402 4.44732 11.8674 4.5 12 4.5Z"
      fill="currentColor"
    />
    <path
      d="M15 9C15 9.79565 14.6839 10.5587 14.1213 11.1213C13.5587 11.6839 12.7956 12 12 12C11.2044 12 10.4413 11.6839 9.87868 11.1213C9.31607 10.5587 9 9.79565 9 9C9 8.20435 9.31607 7.44129 9.87868 6.87868C10.4413 6.31607 11.2044 6 12 6C12.7956 6 13.5587 6.31607 14.1213 6.87868C14.6839 7.44129 15 8.20435 15 9Z"
      fill="currentColor"
    />
  </svg>
);

const DietIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="28 435 16 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M41.0312 438.258H42V453.25H30V438.258H30.9844V437.25H31.9844V438.258H34V437.25H35V438.258H37.0156V437.25H38.0156V438.258H40.0312V437.25H41.0312V438.258ZM41 452.25V439.258H31V452.25H41ZM39 441.258V442.258H33V441.258H39ZM33 450.266V449.266H39V450.266H33ZM33 446.258V445.258H39V446.258H33"
      fill="currentColor"
    />
  </svg>
);

const ProfileIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="26 478 18 21"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M35 488.75C36.0609 488.75 37.0783 488.329 37.8284 487.578C38.5786 486.828 39 485.811 39 484.75C39 483.689 38.5786 482.672 37.8284 481.922C37.0783 481.171 36.0609 480.75 35 480.75C33.9391 480.75 32.9217 481.171 32.1716 481.922C31.4214 482.672 31 483.689 31 484.75C31 485.811 31.4214 486.828 32.1716 487.578C32.9217 488.329 33.9391 488.75 35 488.75ZM32 490.475C29.6875 491.153 28 493.291 28 495.822C28 496.334 28.4156 496.75 28.9281 496.75H41.0719C41.5844 496.75 42 496.334 42 495.822C42 493.291 40.3125 491.153 38 490.475V492.062C38.8625 492.284 39.5 493.069 39.5 494V495.25C39.5 495.525 39.275 495.75 39 495.75H38.5C38.225 495.75 38 495.525 38 495.25C38 494.975 38.225 494.75 38.5 494.75V494C38.5 493.447 38.0531 493 37.5 493C36.9469 493 36.5 493.447 36.5 494V494.75C36.775 494.75 37 494.975 37 495.25C37 495.525 36.775 495.75 36.5 495.75H36C35.725 495.75 35.5 495.525 35.5 495.25V494C35.5 493.069 36.1375 492.284 37 492.062V490.278C36.8125 490.259 36.6219 490.25 36.4281 490.25H33.5719C33.3781 490.25 33.1875 490.259 33 490.278V492.322C33.7219 492.537 34.25 493.206 34.25 494C34.25 494.966 33.4656 495.75 32.5 495.75C31.5344 495.75 30.75 494.966 30.75 494C30.75 493.206 31.2781 492.537 32 492.322V490.475ZM32.5 494.75C32.6989 494.75 32.8897 494.671 33.0303 494.53C33.171 494.39 33.25 494.199 33.25 494C33.25 493.801 33.171 493.61 33.0303 493.47C32.8897 493.329 32.6989 493.25 32.5 493.25C32.3011 493.25 32.1103 493.329 31.9697 493.47C31.829 493.61 31.75 493.801 31.75 494C31.75 494.199 31.829 494.39 31.9697 494.53C32.1103 494.671 32.3011 494.75 32.5 494.75Z"
      fill="currentColor"
    />
  </svg>
);

const Layout = () => {
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const location = useLocation();
  const navigate = useNavigate();
  useStaffInactivityTimer(undefined, '/login');
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [currentDuty, setCurrentDuty] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const notificationsRef = useRef(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadDoctorProfile = async () => {
    try {
      setLoadingDoctor(true);
      const data = await getDoctorProfile();
      setDoctor(data);
    } catch (error) {
      console.error('Failed to load doctor profile:', error);
    } finally {
      setLoadingDoctor(false);
    }
  };

  useEffect(() => {
    loadDoctorProfile();
  }, []);

  useEffect(() => {
    if (!doctor) return;
    let isMounted = true;
    const fetchDuty = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const doctorId = doctor.doctorId || doctor.doctorCode || `D${String(doctor.id || '001').padStart(3, '0')}`;
        
        const response = await fetch(`/api/doctor/current-duty?doctorId=${doctorId}`, { headers });
        if (response.ok) {
          const data = await response.json();
          if (isMounted) setCurrentDuty(data.currentDuty);
        } else {
          if (isMounted) setCurrentDuty('Unassigned');
        }
      } catch (err) {
        if (isMounted) setCurrentDuty('Unassigned');
      }
    };
    fetchDuty();
    const interval = setInterval(fetchDuty, 60000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [doctor]);

  useEffect(() => {
    const handleProfileUpdate = () => {
      loadDoctorProfile();
    };
    window.addEventListener('doctorProfileUpdated', handleProfileUpdate);
    return () => window.removeEventListener('doctorProfileUpdated', handleProfileUpdate);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotificationsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [selectedDutyModal, setSelectedDutyModal] = useState(null);

  const fetchNotifications = async () => {
    try {
      const referrals = await getIncomingReferrals() || [];
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const docName = session?.fullName || session?.name || session?.username || '';
      const docId = session?.doctorId || session?.id || '';

      let dutyNotifs = [];
      try {
        const token = session?.token || localStorage.getItem('hms_token');
        const res = await fetch(`/api/doctor/notifications?doctorName=${encodeURIComponent(docName)}&doctorId=${encodeURIComponent(docId)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (res.ok) {
          dutyNotifs = await res.json() || [];
        }
      } catch (err) {
        console.warn('Failed to fetch doctor duty notifications:', err);
      }

      const formattedDutyNotifs = dutyNotifs.map(n => ({
        ...n,
        isDutyNotif: true,
        seenByReceiver: Boolean(n.read),
      }));

      setNotifications([...referrals, ...formattedDutyNotifs]);
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleNotificationClick = async (notification) => {
    setShowNotificationsDropdown(false);
    if (notification.isDutyNotif) {
      if (!notification.read) {
        try {
          const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
          const token = session?.token || localStorage.getItem('hms_token');
          await fetch(`/api/doctor/notifications/${notification.id}/read`, {
            method: 'PATCH',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          });
          fetchNotifications();
        } catch (e) {
          console.error('Failed to mark notification as read', e);
        }
      }
      setSelectedDutyModal(notification);
      return;
    }

    if (!notification.seenByReceiver) {
      try {
        await markReferralSeen(notification.id);
        fetchNotifications();
      } catch (e) {
        console.error('Failed to mark referral as seen', e);
      }
    }
    navigate(`/doctor/patients/${notification.patientCode}`);
  };

  const unseenCount = notifications.filter(n => !n.seenByReceiver).length;

  const [ongoingConsultation, setOngoingConsultation] = useState(null);
  const [ongoingSurgery, setOngoingSurgery] = useState(null);
  const [surgeryDurationStr, setSurgeryDurationStr] = useState('');

  useEffect(() => {
    const checkConsultation = () => {
      try {
        const stored = localStorage.getItem('ongoingConsultation');
        setOngoingConsultation(stored ? JSON.parse(stored) : null);
      } catch (e) {
        setOngoingConsultation(null);
      }
    };
    
    const checkSurgery = () => {
      try {
        const stored = localStorage.getItem('ongoingSurgery');
        setOngoingSurgery(stored ? JSON.parse(stored) : null);
      } catch (e) {
        setOngoingSurgery(null);
      }
    };

    checkConsultation();
    checkSurgery();
    
    window.addEventListener('consultationStatusChanged', checkConsultation);
    window.addEventListener('surgeryStatusChanged', checkSurgery);
    
    return () => {
      window.removeEventListener('consultationStatusChanged', checkConsultation);
      window.removeEventListener('surgeryStatusChanged', checkSurgery);
    };
  }, []);

  useEffect(() => {
    let intervalId;
    if (ongoingSurgery && ongoingSurgery.startTime) {
      intervalId = setInterval(() => {
        const now = new Date().getTime();
        const diff = now - ongoingSurgery.startTime;
        if (diff < 0) {
          setSurgeryDurationStr('00:00:00');
          return;
        }
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setSurgeryDurationStr(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
      }, 1000);
    } else {
      setSurgeryDurationStr('');
    }
    return () => clearInterval(intervalId);
  }, [ongoingSurgery]);

  const handleLogout = async () => {
    const { logout } = await import('../../auth/services/authService');
    await logout();
    navigate('/login');
  };

  const isOPD = currentDuty && currentDuty.toLowerCase().includes('opd');

  const navItems = [
    { name: 'Dashboard', icon: DashboardIcon, path: '/doctor' },
    { name: 'Active Patients', icon: RosterIcon, path: '/doctor/roster' },
    isOPD ? { name: 'Walk-in', icon: Accessibility, path: '/doctor/walk-in' } : { name: 'Appointments', icon: CalendarIcon, path: '/doctor/appointments' },
    { name: 'Medical Reports', icon: ReportsIcon, path: '/doctor/reports' },
    { name: 'Operation Theatre', icon: OTIcon, path: '/doctor/ot' },
    { name: 'Medical Records', icon: FolderHeart, path: '/doctor/records' },
    { name: 'Blood Bank', icon: BloodIcon, path: '/doctor/blood-bank' },
    { name: 'Prescriptions', icon: RxIcon, path: '/doctor/prescriptions' },
    { name: 'My Patients', icon: PatientsIcon, path: '/doctor/patients' },
  ];

  return (
    <div className="flex flex-col h-screen w-full bg-[#F9F9F9]">
      
      {/* TOPBAR */}
      <header className="h-[75px] bg-white border-b border-gray-200/80 flex items-center justify-between px-6 shrink-0 z-30">
        <div className="flex items-center gap-3 flex-1">
          <div className="flex items-center pl-1 gap-3 cursor-pointer" onClick={() => navigate('/doctor')}>
            <img src={hospitalLogo} alt={hospitalName} className="h-[62px] w-[110px] object-contain" />
            <div className="hidden lg:flex items-center border-l border-gray-150 pl-3 h-8">
              <span className="text-[15px] font-bold text-[#0F2E6B] truncate max-w-[180px]" title={hospitalName}>{hospitalName}</span>
            </div>
          </div>
          
          <div className="flex-1 max-w-[700px] relative ml-[120px]">
            <svg 
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <input 
              type="text" 
              placeholder="Search patients, appointments, doctors..." 
              className="w-full h-[42px] rounded-lg bg-[#F5F6F8] pl-10 pr-4 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#4DA3D4]/40" 
            />
          </div>
        </div>

        {/* ONGOING CONSULTATION, NOTIFICATIONS & EMERGENCY ALERT */}
        <div className="flex items-center justify-end gap-4 min-w-[280px] lg:min-w-[420px] xl:min-w-[450px]">
          {ongoingConsultation && (
            <button 
              onClick={() => navigate(ongoingConsultation.path || `/doctor/patients/${ongoingConsultation.patientId}`)}
              className="bg-[#FFF4E5] hover:bg-[#FFE0B2] text-[#E65100] px-4 py-2.5 rounded-full font-bold text-[13px] transition-all shadow-sm outline-none flex items-center gap-2 border border-[#FFB74D] cursor-pointer shrink-0"
              title="Click to return to active consultation"
            >
              <div className="w-2 h-2 rounded-full bg-[#E65100] animate-pulse"></div>
              Ongoing Consultation
            </button>
          )}

          {ongoingSurgery && (
            <button 
              onClick={() => navigate(ongoingSurgery.path || `/doctor/patients/${ongoingSurgery.patientId}`)}
              className="bg-[#FFF4E5] hover:bg-[#FFE0B2] text-[#E65100] px-4 py-2.5 rounded-full font-bold text-[13px] transition-all shadow-sm outline-none flex items-center gap-2 border border-[#FFB74D] cursor-pointer shrink-0"
              title="Click to return to active surgery"
            >
              <div className="w-2 h-2 rounded-full bg-[#E65100] animate-pulse"></div>
              <span className="flex items-center gap-1.5">
                Ongoing Surgery 
                <span className="bg-white/60 px-1.5 py-0.5 rounded text-[11px] tabular-nums tracking-wider text-[#E65100] inline-block text-center w-[54px] shrink-0">{surgeryDurationStr || '00:00:00'}</span>
              </span>
            </button>
          )}

          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => { setShowNotificationsDropdown(!showNotificationsDropdown); fetchNotifications(); }}
              className="relative p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-[#061E8A] transition-colors outline-none cursor-pointer flex items-center justify-center shrink-0"
            >
              <Bell size={20} strokeWidth={2.5} />
              {unseenCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white shadow-sm ring-2 ring-white">
                  {unseenCount}
                </span>
              )}
            </button>

            {showNotificationsDropdown && (
              <div className="absolute right-0 mt-3 w-[360px] bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] border border-gray-100 z-50 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-[#FAFAFA]">
                  <h3 className="font-extrabold text-[#061E8A] text-[15px]">Notifications</h3>
                  {unseenCount > 0 && (
                    <span className="bg-blue-100 text-[#061E8A] text-xs font-bold px-2 py-0.5 rounded-full">
                      {unseenCount} new
                    </span>
                  )}
                </div>
                <div className="max-h-[350px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-5 py-8 text-center text-gray-500 text-sm font-medium">
                      No notifications yet
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      {notifications.map((notif) => (
                        <button
                          key={notif.isDutyNotif ? `duty_${notif.id}` : `ref_${notif.id}`}
                          onClick={() => handleNotificationClick(notif)}
                          className={`w-full text-left px-5 py-4 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors cursor-pointer outline-none ${!notif.seenByReceiver ? 'bg-blue-50/50' : 'opacity-80'}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!notif.seenByReceiver ? 'bg-blue-500' : 'bg-transparent'}`}></div>
                            <div className="flex-1 min-w-0">
                              {notif.isDutyNotif ? (
                                <>
                                  <p className="text-sm font-bold text-[#061E8A] leading-tight">
                                    {notif.title || "Weekly Duty Schedule"}
                                  </p>
                                  <p className="text-xs text-gray-600 mt-1 whitespace-pre-line line-clamp-2 font-mono">
                                    {notif.message}
                                  </p>
                                </>
                              ) : (
                                <>
                                  <p className="text-sm font-semibold text-gray-900 leading-tight">
                                    Referral: {notif.patientName}
                                  </p>
                                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                    Referred by {formatDoctorDisplayName(notif.referredByDoctorName)}
                                    {notif.notes && <span> - "{notif.notes}"</span>}
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <RealTimeClock />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR */}
        <aside className="w-[251px] bg-[#061E8A] text-white flex flex-col shrink-0 z-10 h-full">
          <div className="px-5 pt-5 pb-1 shrink-0">
            <div className="text-[10px] uppercase text-white/80 font-bold tracking-widest">Main Menu</div>
          </div>

          <nav className="flex flex-col gap-1 px-3.5 mt-1 shrink-0">
            {navItems.map((item) => {
              const isActive = item.path === '/doctor'
                ? location.pathname === '/doctor' || location.pathname === '/doctor/'
                : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 py-2 px-3.5 transition-all text-[13px] font-semibold rounded-xl ${
                    isActive 
                      ? 'bg-white text-[#061E8A] shadow-sm' 
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <item.icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#061E8A]' : 'text-white/80'}`} />
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* PROFILE SECTION */}
          <div className="mt-auto px-4 pb-5 shrink-0 relative" ref={profileMenuRef}>
            {/* Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute bottom-16 left-4 right-4 bg-[#04135e] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <button 
                  onClick={() => { setShowProfileMenu(false); navigate('/doctor/settings'); }}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all cursor-pointer border-none bg-transparent"
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
                <div className="h-[1px] bg-white/10 my-1.5 mx-2" />
                <button 
                  onClick={() => { setShowProfileMenu(false); handleLogout(); }}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer border-none bg-transparent"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            )}

            {/* Profile Card */}
            <div 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all duration-300 select-none group border
                ${showProfileMenu 
                  ? "bg-black/35 border-white/10 shadow-inner" 
                  : "bg-black/20 hover:bg-black/30 border-white/5 shadow-md"
                }`}
            >
              {loadingDoctor ? (
                <div className="text-white/50 text-xs">Loading profile...</div>
              ) : doctor ? (
                <div className="flex items-center gap-3 min-w-0">
                  {/* Avatar with emerald ring */}
                  <div className="h-10 w-10 rounded-full p-[2px] bg-emerald-400 flex-shrink-0 flex items-center justify-center overflow-hidden">
                    <img
                      src={doctor.profilePicture
                        ? (doctor.profilePicture.startsWith('http') || doctor.profilePicture.startsWith('data:') || doctor.profilePicture.startsWith('/') || doctor.profilePicture.startsWith('/uploads/') ? doctor.profilePicture : `/uploads/${doctor.profilePicture}?t=${Date.now()}`)
                        : "https://randomuser.me/api/portraits/women/65.jpg"}
                      alt="Doctor"
                      className="w-full h-full object-cover rounded-full"
                    />
                  </div>
                  {/* Text details */}
                  <div className="flex flex-col min-w-0 leading-tight">
                    <span className="text-sm font-bold text-white tracking-tight truncate">
                      {doctor.fullName || 'Dr. Gangaa'}
                    </span>
                    <span className="text-[10px] font-semibold text-white/80 uppercase tracking-widest mt-0.5 truncate">
                      Doctor
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-white/80 text-sm">Profile unavailable</div>
              )}
              {/* Chevron */}
              <ChevronDown 
                size={18} 
                className={`text-white/80 group-hover:text-white transition-transform duration-300 flex-shrink-0 ml-2
                  ${showProfileMenu ? "rotate-180" : ""}`}
              />
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-8 bg-[#F9F9F9]">
          <Outlet />
        </main>
      </div>

      {/* Duty Notification Detail Modal */}
      {selectedDutyModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-[#061E8A] text-lg">{selectedDutyModal.title}</h3>
              <button
                onClick={() => setSelectedDutyModal(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="text-sm text-gray-700 whitespace-pre-line bg-gray-50 p-4 rounded-xl font-mono leading-relaxed border border-gray-100 max-h-[300px] overflow-y-auto">
              {selectedDutyModal.message}
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedDutyModal(null)}
                className="px-5 py-2 bg-[#061E8A] text-white rounded-xl text-sm font-semibold hover:bg-blue-900 transition-colors cursor-pointer shadow-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
