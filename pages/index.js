import React from "react";
import PageDescription from "@/components/baseComponents/head/pageDescription/PageDescription";
import defaultPage from "@/constants/page-description";
import Snowman from "@/components/snowman/Snowman";

export default function Home() {
  return (
    <>
      <PageDescription {...defaultPage} />
      <Snowman />
    </>
  );
}

export async function getStaticProps() {
  return {
    props: {},
  };
}
