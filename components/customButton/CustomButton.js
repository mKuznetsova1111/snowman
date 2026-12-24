import React, {forwardRef, useEffect, useState} from "react";
import * as PropTypes from "prop-types";
import classNames from "classnames";
import Button from "../baseComponents/gui/button/Button";
import Icon from "../baseComponents/gui/icon/Icon";
import styles from "./CustomButton.module.scss";
import {safeHTML} from "@PS/frontend";
import {useButtonControl} from "@/components/customButton/utils/hooks/useButtonControl";
import {splitClasses} from "@/utils/splitClasses";

const CustomButton = forwardRef(function (
  {
    className,
    children,
    text,
    img,
    icon,
    type = "button",
    onClick: click,
    disabled,
    tag,
    href,
    target,
    timeout,
    eventsData,
    events,
    preventDefault,
    stopPropagation,
    noBorder,
    ...rest
  },
  ref,
) {
  const {onClick, isDisabled} = useButtonControl({
    onClick: click,
    timeout,
    preventDefault,
    stopPropagation,
    events,
    eventsData,
  });

  const classes = splitClasses(className, styles, "customButton");

  return (
    <Button
      ref={ref}
      type={!href ? type : null}
      className={classNames(styles.customButton, classes)}
      onClick={onClick}
      disabled={isDisabled || disabled}
      tag={tag}
      href={href}
      target={target}
      {...rest}
    >
      {!noBorder && <div className={classNames(styles.customButton__border, styles.customButton__border_right)} />}
      {!noBorder && <div className={classNames(styles.customButton__border, styles.customButton__border_full)} />}
      {!noBorder && <div className={classNames(styles.customButton__border, styles.customButton__border_bottom)} />}
      {children ?? (
        <div className={styles.customButton__block}>
          {(img || icon) && (
            <div className={styles.customButton__image}>
              {img && <img src={img} />}
              {icon && <Icon name={icon} />}
            </div>
          )}
          {text && <div className={styles.customButton__text}>{safeHTML(text)}</div>}
        </div>
      )}
    </Button>
  );
});

CustomButton.propTypes = {
  className: PropTypes.string,
  children: PropTypes.node,
};

export default CustomButton;
