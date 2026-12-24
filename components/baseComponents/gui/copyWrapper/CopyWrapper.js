import React from "react";
import * as PropTypes from "prop-types";
import classNames from "classnames";
import styles from "./CopyWrapper.module.scss";
import CustomButton from "@/components/customButton/CustomButton";

export default function CopyWrapper({className, text, onClick}) {
  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    onClick?.();
  };
  return (
    <CustomButton
      onClick={() => handleCopy(text)}
      className={classNames(styles.copyWrapper, className)}
      text={text}
      icon={"button/copy"}
    />
  );
}

CopyWrapper.propTypes = {
  className: PropTypes.string,
  text: PropTypes.string,
  onClick: PropTypes.func,
};
