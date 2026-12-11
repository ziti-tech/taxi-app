import type { Vehicle } from "@/types/booking";

// Photos: Wikimedia Commons, cropped and number plates blurred. Credits are shown in the site footer.
export const bookingVehicles: Vehicle[] = [
  {
    id: "sedan", name: "Sedan", exampleModels: "Swift Dzire, Etios or similar", passengers: 4, luggage: 2, ac: true, availability: "request",
    photo: { src: "/cars/sedan.webp", alt: "Silver Maruti Suzuki Dzire sedan", credit: { author: "Biswarup Ganguly", license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", source: "https://commons.wikimedia.org/wiki/File:Maruti_Suzuki_Dzire_VXi_VVT_-_Subcompact_Car_-_Kolkata_2018-01-17_7574.JPG" } },
  },
  {
    id: "suv", name: "SUV", exampleModels: "Ertiga, Marazzo or similar", passengers: 6, luggage: 3, ac: true, availability: "request",
    photo: { src: "/cars/suv.webp", alt: "White Maruti Suzuki Ertiga SUV", credit: { author: "Retired electrician", license: "CC0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/", source: "https://commons.wikimedia.org/wiki/File:Moscow,_Suzuki_Ertiga,_June_2025_04.jpg" } },
  },
  {
    id: "crysta", name: "Innova Crysta", exampleModels: "Toyota Innova Crysta", passengers: 7, luggage: 4, ac: true, availability: "request",
    photo: { src: "/cars/crysta.webp", alt: "White Toyota Innova Crysta", credit: { author: "Premnath Kudva", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/", source: "https://commons.wikimedia.org/wiki/File:Toyota_Innova_Crysta_2.4_Z_front_right.jpg" } },
  },
];
