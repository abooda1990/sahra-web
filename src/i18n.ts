import { createContext , useContext } from "react";
import type {Lang} from "./genres"

const en = {
  // menu
  search: "Search",
  movies: "Movies",
  series: "Series",
  signOut: "Sign out",
  signOutAsk: "Sign out {name}?",
  otherLang: "العربية",
  // login
  username: "Username",
  password: "Password",
  signIn: "Sign in",
  signingIn: "Signing in...",
  // lists
  loading: "Loading...",
  continueWatching: "Continue watching",
  seeAll: "See all ›",
  previous: "Previous",
  next: "Next",
  noMovies: "No movies found",
  noSeries: "No series found",
  other: "Other",
  titles: "{n} titles",
  genre: "Genre",
  category: "Category",
  year: "Year",
  // details and hero
  back: "← Back",
  play: "Play",
  resume: "Resume",
  moreInfo: "More info",
  cast: "Cast:",
  director: "Director:",
  cantPlay: "This movie can't play in a browser (H.265).",
  season: "Season {n}",
  episode: "Episode {n}",
  minutes: "{n} min",
  soundOn: "Sound on",
  soundOff: "Sound off",
  slide: "Slide {n}",
};

export type Key = keyof typeof en;

// ar must have every key en has: TypeScript fails the build when one is missing
const ar: Record<Key, string> = {
  search: "بحث",
  movies: "أفلام",
  series: "مسلسلات",
  signOut: "تسجيل الخروج",
  signOutAsk: "تسجيل خروج {name}؟",
  otherLang: "English",
  username: "اسم المستخدم",
  password: "كلمة السر",
  signIn: "دخول",
  signingIn: "جارٍ الدخول...",
  loading: "جارٍ التحميل...",
  continueWatching: "تابع المشاهدة",
  seeAll: "عرض الكل ‹",
  previous: "السابق",
  next: "التالي",
  noMovies: "ما في أفلام",
  noSeries: "ما في مسلسلات",
  other: "أخرى",
  titles: "{n} عنوان",
  genre: "النوع",
  category: "الفئة",
  year: "السنة",
  back: "→ رجوع",
  play: "تشغيل",
  resume: "متابعة",
  moreInfo: "معلومات",
  cast: "التمثيل:",
  director: "الإخراج:",
  cantPlay: "هالفيلم ما بيشتغل بالمتصفح (H.265).",
  season: "الموسم {n}",
  episode: "الحلقة {n}",
  minutes: "{n} د",
  soundOn: "تشغيل الصوت",
  soundOff: "كتم الصوت",
  slide: "الشريحة {n}",
};


const texts : Record<Lang , Record<Key , string>> = {en ,ar} ;

// LangContext carries the language from App down to every component, without passing it as a prop
export const LangContext = createContext<Lang>("en");


// useT gives the language and t(), which turns a key into its text in that language.
// {name} in a text is filled from vars: t("signOutAsk", { name: "sam" })

export function useT(){
    const lang = useContext(LangContext);
    function t(key : Key , vars : Record<string , string | number> = {}) : string{
        return texts[lang][key].replace(/\{(\w+)\}/g , (_, name :string)=>
            String(vars[name] ?? "")
        );
    }
    return {lang , t}
}